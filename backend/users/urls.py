from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    CookieTokenBlacklistView,
    CookieTokenRefreshView,
    FirmTeamUserViewSet,
    RoleAwareLoginView,
    UserProfileView,
    csrf_cookie,
)

router = DefaultRouter()
router.register('team', FirmTeamUserViewSet, basename='firm-team')

urlpatterns = [
    path('csrf/', csrf_cookie, name='csrf-cookie'),
    path('login/', RoleAwareLoginView.as_view(), name='api-login'),
    path('profile/', UserProfileView.as_view(), name='user-profile'),
    path('token/refresh/', CookieTokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', CookieTokenBlacklistView.as_view(), name='api-logout'),
] + router.urls
