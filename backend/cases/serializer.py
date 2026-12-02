from rest_framework import serializers

from django.core.validators import FileExtensionValidator
from django.urls import reverse
from rest_framework import serializers

from .models import CaseDocument, RegisterNewCase


class NewCaseRegistrationSerializer(serializers.ModelSerializer):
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
            'created_by',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'firm', 'created_by', 'created_at', 'updated_at']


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
