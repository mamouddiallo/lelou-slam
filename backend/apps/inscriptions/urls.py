from rest_framework.routers import DefaultRouter

from .views import AdhesionViewSet

router = DefaultRouter()
router.register("adhesions", AdhesionViewSet, basename="adhesion")

urlpatterns = router.urls
