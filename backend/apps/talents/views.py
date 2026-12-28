from django.db.models import Count, Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.accounts.permissions import EstEquipe, EstEquipeOuLectureSeule, est_membre_equipe

from .models import Extrait, Talent
from .serializers import (
    ExtraitSerializer,
    TalentDetailSerializer,
    TalentEquipeSerializer,
    TalentListeEquipeSerializer,
    TalentListeSerializer,
)


@extend_schema(tags=["Talents"])
@extend_schema_view(
    list=extend_schema(summary="Lister les talents"),
    retrieve=extend_schema(summary="Fiche d'un talent, avec ses extraits"),
    create=extend_schema(summary="Créer une fiche talent (équipe)", request=TalentEquipeSerializer, responses=TalentEquipeSerializer),
    update=extend_schema(summary="Modifier une fiche talent (équipe)", request=TalentEquipeSerializer, responses=TalentEquipeSerializer),
    partial_update=extend_schema(summary="Modifier partiellement une fiche (équipe)", request=TalentEquipeSerializer, responses=TalentEquipeSerializer),
    destroy=extend_schema(summary="Supprimer une fiche talent (équipe)"),
)
class TalentViewSet(viewsets.ModelViewSet):
    """
    Public : uniquement les talents publiés ET ayant donné leur accord.
    Équipe : toutes les fiches, avec les champs internes (nom complet, accord, statut).
    """

    permission_classes = [EstEquipeOuLectureSeule]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    lookup_field = "slug"
    filterset_fields = ["sous_prefecture", "est_mis_en_avant"]
    search_fields = ["nom_scene", "bio", "citation"]
    ordering_fields = ["ordre", "nom_scene", "created_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return TalentListeEquipeSerializer if est_membre_equipe(self.request.user) else TalentListeSerializer
        if est_membre_equipe(self.request.user):
            return TalentEquipeSerializer
        return TalentDetailSerializer

    def get_queryset(self):
        qs = Talent.objects.annotate(nombre_extraits=Count("extraits")).order_by("ordre", "nom_scene")
        if not est_membre_equipe(self.request.user):
            qs = qs.publies()
        if self.action != "list":
            qs = qs.prefetch_related(Prefetch("extraits", queryset=Extrait.objects.order_by("ordre", "created_at")))
        return qs

    # ── Extraits (équipe) ─────────────────────────────────
    @extend_schema(
        summary="Ajouter un extrait : audio, vidéo ou texte (équipe)",
        description=(
            "type=audio : envoyer le fichier dans « fichier_audio » (multipart/form-data, 10 Mo max). "
            "type=video : remplir « lien_video ». type=texte : remplir « texte »."
        ),
        request={"multipart/form-data": ExtraitSerializer, "application/json": ExtraitSerializer},
        responses={201: ExtraitSerializer},
    )
    @action(detail=True, methods=["post"], url_path="extraits", permission_classes=[EstEquipe])
    def ajouter_extrait(self, request, slug=None):
        talent = self.get_object()
        serializer = ExtraitSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        if "ordre" not in request.data:
            serializer.validated_data["ordre"] = talent.extraits.count()
        serializer.save(talent=talent)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @extend_schema(summary="Supprimer un extrait (équipe)", request=None, responses={204: None})
    @action(
        detail=True,
        methods=["delete"],
        url_path=r"extraits/(?P<extrait_id>\d+)",
        permission_classes=[EstEquipe],
    )
    def supprimer_extrait(self, request, slug=None, extrait_id=None):
        talent = self.get_object()
        extrait = get_object_or_404(Extrait, pk=extrait_id, talent=talent)
        if extrait.fichier_audio:
            extrait.fichier_audio.delete(save=False)
        extrait.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
