from rest_framework.permissions import BasePermission

from administrator.models import User


class CanAccessFirmCases(BasePermission):
    """Allow platform superusers and firm users to access case records."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        return bool(
            user.firm_id
            and user.role in (
                User.Role.FIRM_ADMIN,
                User.Role.LAWYER,
                User.Role.STAFF,
            )
        )
