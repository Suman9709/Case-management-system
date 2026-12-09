from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from administrator.models import User


class RoleAwareTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        token['firm_id'] = user.firm_id
        token['is_superuser'] = user.is_superuser
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        data['user'] = UserProfileSerializer(user).data
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    firm = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'role',
            'is_staff',
            'is_superuser',
            'firm',
        ]

    def get_firm(self, user):
        if not user.firm_id:
            return None
        return {
            'id': user.firm_id,
            'name': user.firm.firm_name,
        }
