from rest_framework.routers import DefaultRouter

from .views import CaseSummaryViewSet, RegisterNewCaseViewSet

router = DefaultRouter()
router.register('registernewcase', RegisterNewCaseViewSet, basename='newcase')
router.register('case-summaries', CaseSummaryViewSet, basename='case-summary')

urlpatterns = router.urls
