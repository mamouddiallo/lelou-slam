from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import MoiSerializer


@extend_schema(tags=["Authentification"], summary="Profil de la personne connectée", responses=MoiSerializer)
class MoiView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(MoiSerializer(request.user).data)
