from django.contrib.auth.password_validation import validate_password
from rest_framework import generics, mixins, serializers, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.renderers import BrowsableAPIRenderer, JSONRenderer
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from administrator.models import User


class RoleAwareLoginView(ObtainAuthToken):
    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle]
    renderer_classes = [JSONRenderer, BrowsableAPIRenderer]

    def get(self, request, *args, **kwargs):
        return Response({'detail': 'Enter your username and password in the POST form.'})

    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        token, _ = Token.objects.get_or_create(user=user)

        firm = None
        if user.firm_id:
            firm = {'id': user.firm_id, 'name': user.firm.firm_name}

        return Response({
            'token': token.key,
            'user': {
                'id': user.id,
                'username': user.username,
                'role': user.role,
                'is_superuser': user.is_superuser,
                'firm': firm,
            },
        })


class LogoutView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        token = getattr(request.user, 'auth_token', None)
        if token:
            token.delete()
        return Response({'detail': 'Logged out.'})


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
        if value not in (User.Role.LAWYER, User.Role.STAFF):
            raise serializers.ValidationError('Firm admins can create lawyer or staff accounts only.')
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
