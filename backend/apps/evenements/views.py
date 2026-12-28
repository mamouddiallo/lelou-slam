import csv

from django.db import IntegrityError, transaction
from django.db.models import Count
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    extend_schema,
    extend_schema_view,
    inline_serializer,
)
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.permissions import EstEquipeOuLectureSeule, est_membre_equipe

from .models import Evenement, InscriptionEvenement, PhotoEvenement
from .serializers import (
    EvenementDetailSerializer,
    EvenementListeEquipeSerializer,
    EvenementListeSerializer,
    InscriptionEquipeSerializer,
    InscriptionPubliqueSerializer,
    PhotoEvenementSerializer,
)


class EstEquipe(EstEquipeOuLectureSeule):
    """Réservé à l'équipe, même en lecture (liste des inscrits, export…)."""

    def has_permission(self, request, view):
        return est_membre_equipe(request.user)


@extend_schema_view(
    list=extend_schema(
        summary="Lister les événements",
        parameters=[
            OpenApiParameter(
                "periode",
                OpenApiTypes.STR,
                enum=["a_venir", "passes"],
                description="a_venir : du plus proche au plus lointain. passes : du plus récent au plus ancien.",
            )
        ],
    ),
    retrieve=extend_schema(summary="Détail d'un événement (infos, retour, photos)"),
    create=extend_schema(summary="Créer un événement (équipe)"),
    update=extend_schema(summary="Modifier un événement (équipe)"),
    partial_update=extend_schema(summary="Modifier partiellement un événement (équipe)"),
    destroy=extend_schema(summary="Supprimer un événement (équipe)"),
)
@extend_schema(tags=["Événements"])
class EvenementViewSet(viewsets.ModelViewSet):
    permission_classes = [EstEquipeOuLectureSeule]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    lookup_field = "slug"
    filterset_fields = ["type"]
    search_fields = ["titre", "description", "lieu"]
    ordering_fields = ["date_debut", "titre"]
    throttle_scope = "inscriptions"  # utilisé seulement par l'action « inscription »

    def get_serializer_class(self):
        if self.action == "list":
            return EvenementListeEquipeSerializer if est_membre_equipe(self.request.user) else EvenementListeSerializer
        return EvenementDetailSerializer

    def get_queryset(self):
        qs = Evenement.objects.annotate(nombre_photos=Count("photos")).order_by("-date_debut")
        if not est_membre_equipe(self.request.user):
            qs = qs.publies()
        if self.action == "retrieve":
            qs = qs.prefetch_related("photos")
        periode = self.request.query_params.get("periode")
        if periode == "a_venir":
            qs = qs.a_venir()
        elif periode == "passes":
            qs = qs.passes()
        return qs

    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user)

    # ── Inscription publique ──────────────────────────────
    @extend_schema(
        summary="S'inscrire à un événement (public)",
        description=(
            "Ouvert à tous. Si l'événement est complet, l'inscription passe en liste d'attente. "
            "Limité à 10 inscriptions par heure et par adresse IP."
        ),
        request=InscriptionPubliqueSerializer,
        responses={
            201: InscriptionPubliqueSerializer,
            400: OpenApiResponse(description="Données invalides, numéro déjà inscrit ou inscriptions fermées"),
        },
    )
    @action(
        detail=True,
        methods=["post"],
        url_path="inscription",
        permission_classes=[AllowAny],
        throttle_classes=[ScopedRateThrottle],
        parser_classes=[JSONParser, FormParser],
    )
    def inscription(self, request, slug=None):
        with transaction.atomic():
            # Verrou sur l'événement : si plusieurs personnes s'inscrivent à la même seconde,
            # elles passent une par une. Sans lui, deux personnes pourraient obtenir la dernière place.
            evenement = get_object_or_404(Evenement.objects.publies().select_for_update(), slug=slug)
            if not evenement.inscription_possible:
                return Response(
                    {"detail": "Les inscriptions sont fermées pour cet événement."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            serializer = InscriptionPubliqueSerializer(data=request.data, context={"evenement": evenement})
            serializer.is_valid(raise_exception=True)
            complet = evenement.places_max is not None and evenement.places_restantes == 0
            statut = InscriptionEvenement.Statut.ATTENTE if complet else InscriptionEvenement.Statut.CONFIRMEE
            try:
                with transaction.atomic():
                    serializer.save(evenement=evenement, statut=statut)
            except IntegrityError:
                # Filet de sécurité : la base refuse un doublon que la vérification n'a pas vu.
                return Response(
                    {"telephone": ["Ce numéro est déjà inscrit à cet événement."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    # ── Liste et export des inscrits (équipe) ─────────────
    @extend_schema(
        summary="Liste des inscrits (équipe)",
        responses=InscriptionEquipeSerializer(many=True),
        parameters=[OpenApiParameter("statut", OpenApiTypes.STR, enum=["confirmee", "attente", "annulee"])],
    )
    @action(detail=True, methods=["get"], url_path="inscrits", permission_classes=[EstEquipe])
    def inscrits(self, request, slug=None):
        evenement = self.get_object()
        qs = evenement.inscriptions.all()
        statut = request.query_params.get("statut")
        if statut:
            qs = qs.filter(statut=statut)
        page = self.paginate_queryset(qs)
        if page is not None:
            return self.get_paginated_response(InscriptionEquipeSerializer(page, many=True).data)
        return Response(InscriptionEquipeSerializer(qs, many=True).data)

    @extend_schema(
        summary="Exporter les inscrits en CSV pour Excel (équipe)",
        responses={(200, "text/csv"): OpenApiTypes.BINARY},
    )
    @action(detail=True, methods=["get"], url_path="inscrits/export", permission_classes=[EstEquipe])
    def export_inscrits(self, request, slug=None):
        evenement = self.get_object()
        reponse = HttpResponse(content_type="text/csv; charset=utf-8")
        reponse["Content-Disposition"] = f'attachment; filename="inscrits-{evenement.slug}.csv"'
        reponse.write("\ufeff")  # BOM : Excel lit correctement les accents
        writer = csv.writer(reponse, delimiter=";")
        writer.writerow(["Nom", "Téléphone", "Âge", "Sous-préfecture", "Rôle", "Statut", "Message", "Inscrit le"])
        for i in evenement.inscriptions.all():
            writer.writerow([
                i.nom,
                i.telephone,
                i.age or "",
                i.sous_prefecture,
                i.get_role_display(),
                i.get_statut_display(),
                i.message,
                i.created_at.strftime("%d/%m/%Y %H:%M"),
            ])
        return reponse

    # ── Photos (équipe) ───────────────────────────────────
    @extend_schema(
        summary="Ajouter des photos à un événement (équipe)",
        description="Envoyer un ou plusieurs fichiers dans le champ « images ».",
        request={
            "multipart/form-data": inline_serializer(
                name="AjoutPhotos",
                fields={
                    "images": serializers.ListField(child=serializers.ImageField()),
                    "legende": serializers.CharField(required=False),
                },
            )
        },
        responses={201: PhotoEvenementSerializer(many=True)},
    )
    @action(
        detail=True,
        methods=["post"],
        url_path="photos",
        permission_classes=[EstEquipe],
        parser_classes=[MultiPartParser, FormParser],
    )
    def ajouter_photos(self, request, slug=None):
        evenement = self.get_object()
        fichiers = request.FILES.getlist("images")
        if not fichiers:
            return Response({"images": "Ajoutez au moins une image."}, status=status.HTTP_400_BAD_REQUEST)
        legende = request.data.get("legende", "")
        depart = evenement.photos.count()
        crees = []
        for n, fichier in enumerate(fichiers):
            serializer = PhotoEvenementSerializer(
                data={"image": fichier, "legende": legende, "ordre": depart + n}
            )
            serializer.is_valid(raise_exception=True)
            crees.append(serializer.save(evenement=evenement))
        return Response(
            PhotoEvenementSerializer(crees, many=True, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(summary="Supprimer une photo (équipe)", request=None, responses={204: None})
    @action(
        detail=True,
        methods=["delete"],
        url_path=r"photos/(?P<photo_id>\d+)",
        permission_classes=[EstEquipe],
    )
    def supprimer_photo(self, request, slug=None, photo_id=None):
        evenement = self.get_object()
        photo = get_object_or_404(PhotoEvenement, pk=photo_id, evenement=evenement)
        photo.image.delete(save=False)
        photo.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(tags=["Événements"])
@extend_schema_view(
    partial_update=extend_schema(summary="Changer le statut d'une inscription (équipe)"),
    destroy=extend_schema(summary="Supprimer une inscription (équipe)"),
)
class InscriptionEvenementViewSet(
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Permet à l'équipe de confirmer, mettre en attente ou annuler une inscription."""

    queryset = InscriptionEvenement.objects.select_related("evenement")
    serializer_class = InscriptionEquipeSerializer
    permission_classes = [EstEquipe]
    http_method_names = ["patch", "delete"]
