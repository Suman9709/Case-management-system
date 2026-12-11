import logging

from django.contrib.auth.password_validation import validate_password
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import DatabaseError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import generics, mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.renderers import BrowsableAPIRenderer, JSONRenderer
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.views import (
    TokenBlacklistView,
    TokenObtainPairView,
    TokenRefreshView,
)

from .serializer import RoleAwareTokenObtainPairSerializer, UserProfileSerializer
from administrator.models import User

logger = logging.getLogger(__name__)


class LoginRateThrottle(AnonRateThrottle):
    """Limit unauthenticated password attempts independently of other API traffic."""

    scope = 'login'


def _set_auth_cookie(response, name, value, lifetime, path):
    response.set_cookie(
        key=name,
        value=value,
        max_age=int(lifetime.total_seconds()),
        httponly=True,
        secure=not settings.DEBUG,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        path=path,
    )


@ensure_csrf_cookie
def csrf_cookie(request):
    return JsonResponse({
        'detail': 'CSRF cookie set.',
        'csrfToken': get_token(request),
    })


@method_decorator(csrf_protect, name='dispatch')
class RoleAwareLoginView(TokenObtainPairView):
    serializer_class = RoleAwareTokenObtainPairSerializer
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]
    renderer_classes = [JSONRenderer, BrowsableAPIRenderer]

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        data = dict(response.data)
        access_token = data.pop('access')
        refresh_token = data.pop('refresh')
        response.data = data

        _set_auth_cookie(
            response, 'access_token', access_token,
            api_settings.ACCESS_TOKEN_LIFETIME, '/',
        )
        _set_auth_cookie(
            response, 'refresh_token', refresh_token,
            api_settings.REFRESH_TOKEN_LIFETIME, '/users/',
        )
        return response

    def get(self, request, *args, **kwargs):
        return Response({'detail': 'Enter your username and password in the POST form.'})


@method_decorator(csrf_protect, name='dispatch')
class CookieTokenRefreshView(TokenRefreshView):
    def post(self, request, *args, **kwargs):
        refresh_token = request.COOKIES.get('refresh_token')
        if not refresh_token:
            raise ValidationError({'refresh': 'Refresh token cookie is missing.'})

        serializer = self.get_serializer(data={'refresh': refresh_token})
        serializer.is_valid(raise_exception=True)
        tokens = serializer.validated_data

        response = Response({'detail': 'Token refreshed.'})
        _set_auth_cookie(
            response, 'access_token', tokens['access'],
            api_settings.ACCESS_TOKEN_LIFETIME, '/',
        )
        if 'refresh' in tokens:
            _set_auth_cookie(
                response, 'refresh_token', tokens['refresh'],
                api_settings.REFRESH_TOKEN_LIFETIME, '/users/',
            )
        return response


@method_decorator(csrf_protect, name='dispatch')
class CookieTokenBlacklistView(TokenBlacklistView):
    def post(self, request, *args, **kwargs):
        refresh_token = request.COOKIES.get('refresh_token')
        if refresh_token:
            serializer = self.get_serializer(data={'refresh': refresh_token})
            try:
                serializer.is_valid(raise_exception=True)
            except (InvalidToken, TokenError):
                # An expired or invalid refresh token must not prevent sign-out.
                pass
            except DatabaseError:
                # Cookie removal should still complete if token blacklisting is unavailable.
                logger.exception('Could not blacklist refresh token during logout.')

        response = Response(status=205)
        response.delete_cookie(
            'access_token', path='/', samesite=settings.AUTH_COOKIE_SAMESITE
        )
        response.delete_cookie(
            'refresh_token', path='/users/', samesite=settings.AUTH_COOKIE_SAMESITE
        )
        return response


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class FirmTeamUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'password', 'is_active', 'date_joined']
        read_only_fields = ['id', 'date_joined']

    def validate_password(self, value):
        attrs = getattr(self, 'initial_data', {})
        validate_password(value, user=User(
            username=attrs.get('username', ''),
            email=attrs.get('email', ''),
        ))
        return value

    def validate_role(self, value):
        allowed_roles = (
            User.Role.LAWYER,
            User.Role.STAFF,
            User.Role.JUNIOR_LAWYER,
            User.Role.ACCOUNTANT,
        )
        if value not in allowed_roles:
            raise serializers.ValidationError(
                'Firm admins can create lawyer, junior lawyer, accountant, or staff accounts.'
            )
        return value

    def create(self, validated_data):
        request = self.context['request']
        password = validated_data.pop('password')
        return User.objects.create_user(
            **validated_data,
            password=password,
            firm=request.user.firm,
        )


class FirmTeamUserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    """Firm admins can list users in their firm; account provisioning is POST-only."""

    serializer_class = FirmTeamUserSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        user = self.request.user
        if user.is_superuser:
            return User.objects.all().order_by('username')
        if user.role != User.Role.FIRM_ADMIN or not user.firm_id:
            return User.objects.none()
        return User.objects.filter(firm_id=user.firm_id).order_by('username')

    def create(self, request, *args, **kwargs):
        if request.user.is_superuser or request.user.role != User.Role.FIRM_ADMIN or not request.user.firm_id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('Only a firm admin can create users for their firm.')
        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=['post'], url_path='reset-password')
    def reset_password(self, request, pk=None):
        target = self.get_object()
        if (
            request.user.is_superuser
            or request.user.role != User.Role.FIRM_ADMIN
            or not request.user.firm_id
            or target.firm_id != request.user.firm_id
            or target.role == User.Role.FIRM_ADMIN
            or target.is_superuser
        ):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You can reset passwords only for staff in your firm.')

        password = request.data.get('password')
        password_confirmation = request.data.get('password_confirmation')
        if not isinstance(password, str) or not password:
            raise ValidationError({'password': 'Enter a new password.'})
        if password != password_confirmation:
            raise ValidationError({'password_confirmation': 'Passwords do not match.'})
        try:
            validate_password(password, user=target)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': error.messages}) from error

        from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
        with transaction.atomic():
            target.set_password(password)
            target.save(update_fields=['password'])
            for outstanding_token in OutstandingToken.objects.filter(user=target):
                BlacklistedToken.objects.get_or_create(token=outstanding_token)

        return Response({'detail': 'Staff password updated.'})
