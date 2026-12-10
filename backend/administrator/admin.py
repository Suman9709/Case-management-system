from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import RegisterFirm, User


@admin.register(RegisterFirm)
class RegisterFirmAdmin(admin.ModelAdmin):
    list_display = ("firm_name", "firm_email", "is_active", "created_at")
    search_fields = ("firm_name", "firm_email")
    list_filter = ("is_active",)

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
