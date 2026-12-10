
import os
import re
import uuid

from django.core.validators import FileExtensionValidator
from django.db import models

from administrator.models import RegisterFirm, User


def case_document_upload_path(instance, filename):
    client_name = instance.case.client_name

    # Make folder name filesystem-friendly
    folder_name = re.sub(
        r"[^a-zA-Z0-9_-]",
        "_",
        client_name.strip()
    )

    extension = os.path.splitext(filename)[1].lower()
    unique_filename = f"{uuid.uuid4()}{extension}"

    return (
        f"firms/{instance.case.firm_id}/"
        f"cases/{folder_name}_{instance.case_id}/"
        f"{unique_filename}"
    )


class RegisterNewCase(models.Model):

    class CaseStatus(models.TextChoices):
        OPEN = "OPEN", "Open"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        CLOSED = "CLOSED", "Closed"


    class CaseType(models.TextChoices):
        CRIMINAL = "CRIMINAL", "Criminal"
        CIVIL = "CIVIL", "Civil"
        FAMILY = "FAMILY", "Family"
        PROPERTY = "PROPERTY", "Property"
        CONSUMER = "CONSUMER", "Consumer"
        LABOUR = "LABOUR", "Labour"
        CORPORATE = "CORPORATE", "Corporate"
        OTHER = "OTHER", "Other"


    class CasePriority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"


    case_title = models.CharField(max_length=255)

    case_number = models.CharField(max_length=100,blank=True)

    case_type = models.CharField( max_length=20, choices=CaseType.choices, default=CaseType.CRIMINAL)

    case_category = models.CharField( max_length=100, blank=True)

    case_description = models.TextField(blank=True)


    fir_number = models.CharField( max_length=100, blank=True)

    fir_date = models.DateField( null=True, blank=True)

    act = models.CharField( max_length=255, blank=True)

    police_station = models.CharField( max_length=255, blank=True)


    court_name = models.CharField(max_length=255)

    court_room = models.CharField( max_length=100, blank=True)

    judge_name = models.CharField( max_length=255, blank=True)

    district = models.CharField(max_length=255)

    village = models.CharField( max_length=255, blank=True)


    client_name = models.CharField(max_length=255)

    party_name = models.CharField( max_length=255, blank=True)

    opposite_advocate = models.CharField( max_length=255, blank=True)

    filing_date = models.DateField( null=True, blank=True)

    next_hearing_date = models.DateTimeField( null=True, blank=True)

    case_priority = models.CharField( max_length=20, choices=CasePriority.choices, default=CasePriority.MEDIUM)

    case_status = models.CharField( max_length=20, choices=CaseStatus.choices, default=CaseStatus.OPEN)

    internal_notes = models.TextField(blank=True)

    created_at = models.DateTimeField( auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)
    

    firm = models.ForeignKey( RegisterFirm, on_delete=models.PROTECT, related_name="cases")

    created_by = models.ForeignKey( User, on_delete=models.PROTECT, related_name="created_cases")

    assigned_to = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        related_name="assigned_cases",
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint( fields=["firm", "case_number"], condition=~models.Q(case_number=""), name="unique_case_number_per_firm")
    ]

    def __str__(self):
        return f"{self.case_title} - {self.client_name}"

class CaseDocument(models.Model):

    case = models.ForeignKey(
        RegisterNewCase,
        on_delete=models.CASCADE,
        related_name="documents"
    )

    file = models.FileField(
        upload_to=case_document_upload_path,
        validators=[FileExtensionValidator(allowed_extensions=["pdf"])]
    )

    document_name = models.CharField(max_length=255, blank=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.case.case_number} - {self.document_name or self.file.name}"


class CaseSummary(models.Model):
    case = models.ForeignKey(RegisterNewCase, on_delete=models.CASCADE, related_name="summaries")
    hearing_date = models.DateField()
    title = models.CharField(max_length=255)
    summary = models.TextField()
    created_by = models.ForeignKey(User, on_delete=models.PROTECT, related_name="case_summaries")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-hearing_date", "-created_at"]

    def __str__(self):
        return f"{self.case.case_title} - {self.hearing_date} - {self.title}"
