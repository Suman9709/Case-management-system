from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.contrib.auth.validators import UnicodeUsernameValidator
from rest_framework import serializers

from .models import RegisterFirm, User


class RegisterFirmSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        write_only=True,
        required=False,
        max_length=150,
        validators=[UnicodeUsernameValidator()],
    )
    password = serializers.CharField(write_only=True, required=False, trim_whitespace=False)

    class Meta:
        model = RegisterFirm
        fields = [
            'id',
            'firm_name',
            'firm_email',
            'firm_contact_number',
            'firm_logo',
            'is_active',
            'username',
            'password',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')

        if self.instance is None and not username:
            raise serializers.ValidationError({'username': 'This field is required when creating a firm login.'})
        if self.instance is None and not password:
            raise serializers.ValidationError({'password': 'This field is required when creating a firm login.'})

        if username:
            users = User.objects.filter(username=username)
            if self.instance is not None:
                firm_admin_ids = self.instance.users.filter(
                    role=User.Role.FIRM_ADMIN
                ).values_list('id', flat=True)
                users = users.exclude(id__in=firm_admin_ids)
            if users.exists():
                raise serializers.ValidationError({'username': 'A user with this username already exists.'})

        if password:
            validate_password(password, user=User(username=username or ''))

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        username = validated_data.pop('username')
        password = validated_data.pop('password')
        firm = RegisterFirm.objects.create(**validated_data)
        User.objects.create_user(
            username=username,
            email=firm.firm_email,
            password=password,
            firm=firm,
            role=User.Role.FIRM_ADMIN,
            is_active=firm.is_active,
        )
        return firm

    @transaction.atomic
    def update(self, instance, validated_data):
        username = validated_data.pop('username', None)
        password = validated_data.pop('password', None)
        firm = super().update(instance, validated_data)

        firm_admin = firm.users.filter(role=User.Role.FIRM_ADMIN).first()
        if firm_admin:
            if username:
                firm_admin.username = username
            if password:
                firm_admin.set_password(password)
            firm_admin.email = firm.firm_email
            firm_admin.is_active = firm.is_active
            firm_admin.save()

        return firm
