import csv

from django.db import IntegrityError, transaction
from django.db.models import Count
from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, extend_schema_view, inline_serializer
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.permissions import EstEquipe

from .models import Adhesion
from .serializers import AdhesionEquipeSerializer, AdhesionPubliqueSerializer


@extend_schema(tags=["Inscriptions (adhésions)"])
@extend_schema_view(
    create=extend_schema(
        summary="Rejoindre Lelou Slam (public)",
        description="Formulaire public. Limité à 10 envois par heure et par adresse IP.",
        request=AdhesionPubliqueSerializer,
        responses={201: AdhesionPubliqueSerializer},
    ),
    list=extend_schema(summary="Lister les adhésions (équipe)"),
    retrieve=extend_schema(summary="Détail d'une adhésion (équipe)"),
    partial_update=extend_schema(summary="Changer le statut ou la note interne (équipe)"),
    destroy=extend_schema(summary="Supprimer une adhésion (équipe)"),
)
class AdhesionViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Adhesion.objects.all()
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["type", "statut", "sous_prefecture"]
    search_fields = ["nom", "telephone", "sous_prefecture", "message"]
    ordering_fields = ["created_at", "nom"]
    throttle_scope = "inscriptions"

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [EstEquipe()]

    def get_throttles(self):
        if self.action == "create":
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_serializer_class(self):
        if self.action == "create":
            return AdhesionPubliqueSerializer
        return AdhesionEquipeSerializer

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError as erreur:
            # Double clic : deux envois identiques à la même seconde. La base garde le premier.
            raise ValidationError(
                {"telephone": ["Vous êtes déjà inscrit pour ce choix. Nous vous recontacterons bientôt."]}
            ) from erreur

    @extend_schema(
        summary="Exporter les adhésions en CSV pour Excel (équipe)",
        description="Accepte les mêmes filtres que la liste : ?type=benevole&statut=nouvelle…",
        responses={(200, "text/csv"): OpenApiTypes.BINARY},
    )
    @action(detail=False, methods=["get"], url_path="export")
    def export(self, request):
        qs = self.filter_queryset(self.get_queryset())
        reponse = HttpResponse(content_type="text/csv; charset=utf-8")
        reponse["Content-Disposition"] = 'attachment; filename="adhesions-lelou-slam.csv"'
        reponse.write("\ufeff")  # BOM : Excel lit correctement les accents
        writer = csv.writer(reponse, delimiter=";")
        writer.writerow(["Nom", "Téléphone", "Choix", "Âge", "Sous-préfecture", "Statut", "Message", "Reçue le"])
        for a in qs:
            writer.writerow([
                a.nom,
                a.telephone,
                a.get_type_display(),
                a.age or "",
                a.sous_prefecture,
                a.get_statut_display(),
                a.message,
                a.created_at.strftime("%d/%m/%Y %H:%M"),
            ])
        return reponse

    @extend_schema(
        summary="Chiffres clés des adhésions (équipe)",
        description="Pour le tableau de bord : total, nouvelles à traiter, répartition par choix et par statut.",
        responses=inline_serializer(
            name="StatsAdhesions",
            fields={
                "total": serializers.IntegerField(),
                "a_traiter": serializers.IntegerField(),
                "par_type": serializers.DictField(child=serializers.IntegerField()),
                "par_statut": serializers.DictField(child=serializers.IntegerField()),
            },
        ),
    )
    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request):
        qs = self.get_queryset()
        par_type = {c: 0 for c in Adhesion.Type.values}
        par_type.update({r["type"]: r["n"] for r in qs.values("type").annotate(n=Count("id"))})
        par_statut = {c: 0 for c in Adhesion.Statut.values}
        par_statut.update({r["statut"]: r["n"] for r in qs.values("statut").annotate(n=Count("id"))})
        return Response(
            {
                "total": qs.count(),
                "a_traiter": par_statut[Adhesion.Statut.NOUVELLE],
                "par_type": par_type,
                "par_statut": par_statut,
            },
            status=status.HTTP_200_OK,
        )
