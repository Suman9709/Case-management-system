from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import FirmTeamUserViewSet, LogoutView, RoleAwareLoginView

router = DefaultRouter()
router.register('team', FirmTeamUserViewSet, basename='firm-team')

urlpatterns = [
    path('login/', RoleAwareLoginView.as_view(), name='api-login'),
    path('logout/', LogoutView.as_view(), name='api-logout'),
] + router.urls
