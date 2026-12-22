from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import StatistiquesViewSet, SuiviView

router = DefaultRouter()
router.register("stats", StatistiquesViewSet, basename="stats")

urlpatterns = [
    path("track/", SuiviView.as_view(), name="suivi"),
] + router.urls
