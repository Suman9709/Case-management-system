from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.exceptions import ValidationError as DjangoValidationError
from django import forms
from django.db import transaction

from .models import RegisterFirm, User

admin.site.site_header = "Lexora by Velqo"
admin.site.site_title = "Lexora by Velqo Admin"
admin.site.index_title = "Firm administration"


class RegisterFirmAdminForm(forms.ModelForm):
    username = forms.CharField(
        max_length=150,
        validators=[UnicodeUsernameValidator()],
        required=False,
        help_text="Login username for this firm's admin.",
    )
    password = forms.CharField(
        required=False,
        strip=False,
        widget=forms.PasswordInput(render_value=False),
        help_text="Required when creating a firm. Leave blank when editing to keep the current password.",
    )

    class Meta:
        model = RegisterFirm
        fields = (
            "firm_name",
            "firm_email",
            "firm_contact_number",
            "firm_logo",
            "is_active",
            "username",
            "password",
        )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.firm_admin = None
        if self.instance and self.instance.pk:
            self.firm_admin = self.instance.users.filter(role=User.Role.FIRM_ADMIN).first()
        if self.firm_admin is None:
            self.fields["username"].required = True
            self.fields["password"].required = True

    def clean_username(self):
        username = self.cleaned_data.get("username", "")
        if not username:
            return username
        users = User.objects.filter(username=username)
        if self.firm_admin:
            users = users.exclude(pk=self.firm_admin.pk)
        if users.exists():
            raise forms.ValidationError("A user with this username already exists.")
        return username

    def clean(self):
        cleaned_data = super().clean()
        username = cleaned_data.get("username") or getattr(self.firm_admin, "username", "")
        password = cleaned_data.get("password")
        if password:
            firm_admin_candidate = User(
                username=username,
                email=cleaned_data.get("firm_email", ""),
            )
            try:
                validate_password(password, user=firm_admin_candidate)
            except DjangoValidationError as error:
                self.add_error("password", error.messages)
        return cleaned_data


@admin.register(RegisterFirm)
class RegisterFirmAdmin(admin.ModelAdmin):
    form = RegisterFirmAdminForm
    list_display = ("firm_name", "firm_email", "is_active", "created_at")
    search_fields = ("firm_name", "firm_email")
    list_filter = ("is_active",)
    fields = (
        "firm_name",
        "firm_email",
        "firm_contact_number",
        "firm_logo",
        "is_active",
        "username",
        "password",
    )

    @transaction.atomic
    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        username = form.cleaned_data["username"]
        password = form.cleaned_data["password"]
        firm_admin = obj.users.filter(role=User.Role.FIRM_ADMIN).first()

        if firm_admin is None:
            User.objects.create_user(
                username=username,
                email=obj.firm_email,
                password=password,
                firm=obj,
                role=User.Role.FIRM_ADMIN,
                is_active=obj.is_active,
            )
            return

        if username:
            firm_admin.username = username
        firm_admin.email = obj.firm_email
        firm_admin.is_active = obj.is_active
        if password:
            firm_admin.set_password(password)
        firm_admin.save()

    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_add_permission(self, request):
        return request.user.is_superuser

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser


@admin.register(User)
class SuperAdminUserAdmin(DjangoUserAdmin):
    list_display = ("username", "email", "firm", "role", "is_active")
    list_filter = ("role", "is_active", "firm")
    search_fields = ("username", "email", "firm__firm_name")
    ordering = ("firm__firm_name", "username")
    fieldsets = (
        (None, {"fields": ("username", "password")}),
        ("Firm", {"fields": ("firm", "role")}),
        ("Personal info", {"fields": ("first_name", "last_name", "email")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )

    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_delete_permission(self, request, obj=None):
        return False
