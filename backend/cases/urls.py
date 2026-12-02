from rest_framework.routers import DefaultRouter

from .views import RegisterNewCaseViewSet

router = DefaultRouter()
router.register('registernewcase', RegisterNewCaseViewSet, basename='newcase')

urlpatterns = router.urls
