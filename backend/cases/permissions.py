from rest_framework.permissions import BasePermission

from administrator.models import User


class CanAccessFirmCases(BasePermission):
    """Firm admins oversee the firm; workers only access their assignments."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        if not user.firm_id or user.role not in User.Role.values:
            return False
        action = getattr(view, 'action', None)
        if action == 'create' or action == 'destroy':
            return user.role == User.Role.FIRM_ADMIN
        return True
