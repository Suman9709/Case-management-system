from rest_framework.routers import DefaultRouter

from .views import RegisterFirmViewSet

router = DefaultRouter()
router.register('firms', RegisterFirmViewSet, basename='firm')

urlpatterns = router.urls
