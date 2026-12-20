from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.accounts.permissions import EstEquipeOuLectureSeule, est_membre_equipe

from .models import Annonce
from .serializers import AnnonceSerializer


@extend_schema_view(
    list=extend_schema(summary="Lister les annonces"),
    retrieve=extend_schema(summary="Détail d'une annonce"),
    create=extend_schema(summary="Créer une annonce (équipe)"),
    update=extend_schema(summary="Modifier une annonce (équipe)"),
    partial_update=extend_schema(summary="Modifier partiellement une annonce (équipe)"),
    destroy=extend_schema(summary="Supprimer une annonce (équipe)"),
)
@extend_schema(tags=["Annonces"])
class AnnonceViewSet(viewsets.ModelViewSet):
    """
    Le public voit uniquement les annonces visibles (publiées, parues, non expirées).
    L'équipe voit toutes les annonces, y compris les brouillons et les expirées.
    """

    serializer_class = AnnonceSerializer
    permission_classes = [EstEquipeOuLectureSeule]
    parser_classes = [JSONParser, MultiPartParser, FormParser]  # MultiPart : upload d'image
    lookup_field = "slug"
    filterset_fields = ["est_epinglee", "est_publiee"]
    search_fields = ["titre", "contenu"]
    ordering_fields = ["date_publication", "date_expiration", "titre"]

    def get_queryset(self):
        qs = Annonce.objects.select_related("auteur")
        if est_membre_equipe(self.request.user):
            return qs
        return qs.visibles()

    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user)

    @extend_schema(
        summary="Annonce épinglée (bandeau du site)",
        description="Renvoie l'annonce épinglée visible la plus récente, ou 204 s'il n'y en a aucune.",
        responses={200: AnnonceSerializer, 204: OpenApiResponse(description="Aucune annonce épinglée")},
    )
    @action(detail=False, methods=["get"], url_path="epinglee")
    def epinglee(self, request):
        annonce = (
            Annonce.objects.visibles()
            .filter(est_epinglee=True)
            .order_by("-date_publication")
            .first()
        )
        if annonce is None:
            return Response(status=status.HTTP_204_NO_CONTENT)
        return Response(self.get_serializer(annonce).data)
