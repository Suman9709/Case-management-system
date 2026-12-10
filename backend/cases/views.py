from pathlib import Path

from django.db import transaction
from django.http import FileResponse, Http404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import BasePermission
from rest_framework.response import Response
from django.utils import timezone
from administrator.models import User

from .models import CaseDocument, CaseSummary, RegisterNewCase
from .permissions import CanAccessFirmCases
from .serializer import CaseDocumentSerializer, CaseSummarySerializer, NewCaseRegistrationSerializer

class RegisterNewCaseViewSet(viewsets.ModelViewSet):
    serializer_class = NewCaseRegistrationSerializer
    queryset = RegisterNewCase.objects.all()
    permission_classes = [CanAccessFirmCases]

    def get_serializer_class(self):
        if getattr(self, 'action', None) == 'documents':
            return CaseDocumentSerializer
        return super().get_serializer_class()

    def get_queryset(self):
        if self.request.user.is_superuser:
            return RegisterNewCase.objects.select_related('firm', 'created_by', 'assigned_to')
        if not self.request.user.firm_id:
            return RegisterNewCase.objects.none()
        cases = RegisterNewCase.objects.filter(firm_id=self.request.user.firm_id)
        if self.request.user.role != User.Role.FIRM_ADMIN:
            cases = cases.filter(assigned_to=self.request.user)
        return cases.select_related('firm', 'created_by', 'assigned_to')

    def perform_create(self, serializer):
        if self.request.user.is_superuser:
            if not serializer.validated_data.get('firm'):
                raise ValidationError({'firm': 'Select a firm for this case.'})
            serializer.save(created_by=self.request.user)
            return
        if not self.request.user.firm_id:
            raise ValidationError('Your account is not linked to a firm.')
        serializer.save(firm=self.request.user.firm, created_by=self.request.user)

    @action(detail=False, methods=['get'], url_path='today')
    def today(self, request):
        """Cases whose next hearing date is today in the configured timezone."""
        cases = self.get_queryset().filter(
            next_hearing_date__date=timezone.localdate()
        )
        page = self.paginate_queryset(cases)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        return Response(self.get_serializer(cases, many=True).data)

    @action(detail=False, methods=['get'], url_path='summary')
    def summary(self, request):
        cases = self.get_queryset()
        today = timezone.localdate()
        return Response({
            'total_cases': cases.count(),
            'open_cases': cases.filter(case_status=RegisterNewCase.CaseStatus.OPEN).count(),
            'in_progress_cases': cases.filter(
                case_status=RegisterNewCase.CaseStatus.IN_PROGRESS
            ).count(),
            'closed_cases': cases.filter(case_status=RegisterNewCase.CaseStatus.CLOSED).count(),
            'hearings_today': cases.filter(next_hearing_date__date=today).count(),
        })

    @action(
        detail=True,
        methods=['get', 'post'],
        url_path='documents',
        parser_classes=[MultiPartParser, FormParser],
    )
    def documents(self, request, pk=None):
        case = self.get_object()

        if request.method == 'GET':
            documents = case.documents.order_by('-uploaded_at')
            serializer = CaseDocumentSerializer(
                documents, many=True, context=self.get_serializer_context()
            )
            return Response(serializer.data)

        files = request.FILES.getlist('files') or request.FILES.getlist('file')
        if not files:
            raise ValidationError({'files': 'Upload at least one PDF using the "files" field.'})

        names = request.data.getlist('document_names')
        if names and len(names) != len(files):
            raise ValidationError({
                'document_names': 'Provide one document name for each uploaded file.'
            })
        if not names:
            single_name = request.data.get('document_name')
            names = [single_name or uploaded_file.name for uploaded_file in files]

        serializers_to_save = []
        errors = []
        for uploaded_file, document_name in zip(files, names):
            serializer = CaseDocumentSerializer(
                data={'file': uploaded_file, 'document_name': document_name},
                context=self.get_serializer_context(),
            )
            if serializer.is_valid():
                serializers_to_save.append(serializer)
                errors.append(None)
            else:
                errors.append(serializer.errors)

        if any(errors):
            raise ValidationError({'documents': errors})

        with transaction.atomic():
            documents = [serializer.save(case=case) for serializer in serializers_to_save]

        response_serializer = CaseDocumentSerializer(
            documents, many=True, context=self.get_serializer_context()
        )
        return Response(response_serializer.data, status=201)

    @action(
        detail=True,
        methods=['get'],
        url_path=r'documents/(?P<document_id>[^/.]+)/download',
        url_name='document-download',
    )
    def document_download(self, request, pk=None, document_id=None):
        case = self.get_object()
        try:
            document = case.documents.get(pk=document_id)
        except CaseDocument.DoesNotExist:
            raise Http404('Document not found.')

        return FileResponse(
            document.file.open('rb'),
            as_attachment=True,
            filename=Path(document.file.name).name,
        )


class CaseSummaryPermissions(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user and user.is_authenticated and (
                user.is_superuser or (user.firm_id and user.role in User.Role.values)
            )
        )


class CaseSummaryViewSet(viewsets.ModelViewSet):
    serializer_class = CaseSummarySerializer
    permission_classes = [CaseSummaryPermissions]

    def get_queryset(self):
        user = self.request.user
        cases = RegisterNewCase.objects.all()
        if not user.is_superuser:
            if not user.firm_id:
                return CaseSummary.objects.none()
            cases = cases.filter(firm_id=user.firm_id)
            if user.role != User.Role.FIRM_ADMIN:
                cases = cases.filter(assigned_to=user)
        queryset = CaseSummary.objects.filter(case__in=cases).select_related("case", "created_by")
        case_id = self.request.query_params.get("case")
        if case_id:
            queryset = queryset.filter(case_id=case_id)
        return queryset

    def perform_create(self, serializer):
        case = serializer.validated_data["case"]
        user = self.request.user
        allowed = RegisterNewCase.objects.filter(pk=case.pk)
        if not user.is_superuser:
            allowed = allowed.filter(firm_id=user.firm_id)
            if user.role != User.Role.FIRM_ADMIN:
                allowed = allowed.filter(assigned_to=user)
        if not allowed.exists():
            raise ValidationError({"case": "You cannot access this case."})
        serializer.save(created_by=user)
