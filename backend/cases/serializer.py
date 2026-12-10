from django.core.validators import FileExtensionValidator
from django.urls import reverse
from rest_framework import serializers

from administrator.models import RegisterFirm, User

from .models import CaseDocument, CaseSummary, RegisterNewCase


class NewCaseRegistrationSerializer(serializers.ModelSerializer):
    firm = serializers.PrimaryKeyRelatedField(
        queryset=RegisterFirm.objects.all(),
        required=False,
    )
    assigned_to = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), required=False, allow_null=True,
    )
    assigned_to_username = serializers.CharField(source='assigned_to.username', read_only=True)
    assigned_to_role = serializers.CharField(source='assigned_to.role', read_only=True)

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user and not (user.is_superuser or user.role == User.Role.FIRM_ADMIN):
            fields['assigned_to'].read_only = True
        return fields

    class Meta:
        model = RegisterNewCase
        fields = [
            'id',
            'case_title',
            'case_number',
            'case_type',
            'case_category',
            'case_description',
            'fir_number',
            'fir_date',
            'act',
            'police_station',
            'court_name',
            'court_room',
            'judge_name',
            'district',
            'village',
            'client_name',
            'party_name',
            'opposite_advocate',
            'filing_date',
            'next_hearing_date',
            'case_priority',
            'case_status',
            'internal_notes',
            'firm',
            'assigned_to',
            'assigned_to_username',
            'assigned_to_role',
            'created_by',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']
        validators = []

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        selected_firm = attrs.get('firm')

        if user and user.is_superuser:
            if self.instance is None and selected_firm is None:
                raise serializers.ValidationError({
                    'firm': 'Select the firm this case belongs to.'
                })
            effective_firm = selected_firm or getattr(self.instance, 'firm', None)
        elif user:
            if not user.firm_id:
                raise serializers.ValidationError('Your account is not linked to a firm.')
            if selected_firm and selected_firm.pk != user.firm_id:
                raise serializers.ValidationError({
                    'firm': 'You can only create cases for your own firm.'
                })
            effective_firm = user.firm
        else:
            effective_firm = None

        case_number = attrs.get(
            'case_number',
            self.instance.case_number if self.instance else '',
        )
        if effective_firm and case_number:
            duplicates = RegisterNewCase.objects.filter(
                firm=effective_firm,
                case_number=case_number,
            )
            if self.instance:
                duplicates = duplicates.exclude(pk=self.instance.pk)
            if duplicates.exists():
                raise serializers.ValidationError({
                    'case_number': 'This case number is already used by this firm.'
                })

        assignee = attrs.get(
            'assigned_to',
            self.instance.assigned_to if self.instance else None,
        )
        if assignee and effective_firm:
            if assignee.firm_id != effective_firm.pk:
                raise serializers.ValidationError({
                    'assigned_to': 'Choose an active team member from this firm.'
                })
            if not assignee.is_active or assignee.role == User.Role.FIRM_ADMIN:
                raise serializers.ValidationError({
                    'assigned_to': 'Choose an active staff member or lawyer.'
                })

        return attrs


class CaseDocumentSerializer(serializers.ModelSerializer):
    file = serializers.FileField(
        write_only=True,
        validators=[FileExtensionValidator(allowed_extensions=['pdf'])],
    )
    file_name = serializers.SerializerMethodField()
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = CaseDocument
        fields = [
            'id',
            'file',
            'file_name',
            'document_name',
            'uploaded_at',
            'download_url',
        ]
        read_only_fields = ['id', 'file_name', 'uploaded_at', 'download_url']

    def get_file_name(self, obj):
        return obj.file.name.rsplit('/', 1)[-1]

    def get_download_url(self, obj):
        request = self.context.get('request')
        url = reverse(
            'newcase-document-download',
            kwargs={'pk': obj.case_id, 'document_id': obj.pk},
        )
        return request.build_absolute_uri(url) if request else url


class CaseSummarySerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = CaseSummary
        fields = ["id", "case", "hearing_date", "title", "summary", "created_by", "created_by_username", "created_at", "updated_at"]
        read_only_fields = ["id", "created_by", "created_by_username", "created_at", "updated_at"]

    def validate(self, attrs):
        if self.instance and "case" in attrs and attrs["case"].pk != self.instance.case_id:
            raise serializers.ValidationError({"case": "A summary cannot be moved to another case."})
        return attrs
