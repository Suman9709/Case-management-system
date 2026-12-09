from django.db import models

from django.contrib.auth.models import AbstractUser
# Create your models here.
# create firm model
# firm name
# firm email
# firm contact number
# firm logo
# firm username password
# role




class RegisterFirm(models.Model):

    firm_name = models.CharField(max_length=255)

    firm_email = models.EmailField(unique=True)

    firm_contact_number = models.CharField(
        max_length=20,
        blank=True
    )

    firm_logo = models.ImageField(
        upload_to="firm_logos/",
        null=True,
        blank=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.firm_name
    
    
class User(AbstractUser):

    class Role(models.TextChoices):
        FIRM_ADMIN = "FIRM_ADMIN", "Firm Admin"
        LAWYER = "LAWYER", "Lawyer"
        STAFF = "STAFF", "Staff"
        JUNIOR_LAWYER = "JUNIOR_LAWYER", "Junior Lawyer"
        ACCOUNTANT = "ACCOUNTANT", "Accountant"

    firm = models.ForeignKey(
        RegisterFirm,
        on_delete=models.PROTECT,
        related_name="users",
        null=True,
        blank=True
    )

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.FIRM_ADMIN
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.username} - {self.role}"
