from rest_framework.routers import DefaultRouter

from .views import EvenementViewSet, InscriptionEvenementViewSet

router = DefaultRouter()
router.register("evenements", EvenementViewSet, basename="evenement")
router.register("inscriptions-evenements", InscriptionEvenementViewSet, basename="inscription-evenement")

urlpatterns = router.urls
