from datetime import date, timedelta

from django.db.models import Count
from django.db.models.functions import TruncMonth
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.permissions import EstEquipe

from .models import PageVue, detecter_appareil, detecter_source, empreinte_visiteur, est_un_robot
from .serializers import (
    LigneClassementSerializer,
    PointSerieSerializer,
    SuiviSerializer,
    TableauDeBordSerializer,
)

PARAM_JOURS = OpenApiParameter("jours", OpenApiTypes.INT, description="Nombre de jours (défaut : 30, max : 365)")


def adresse_ip(request):
    transmise = request.META.get("HTTP_X_FORWARDED_FOR")
    return transmise.split(",")[0].strip() if transmise else request.META.get("REMOTE_ADDR", "")


def lire_jours(request, defaut=30, maximum=365):
    try:
        return max(1, min(int(request.query_params.get("jours", defaut)), maximum))
    except (TypeError, ValueError):
        return defaut


def chiffres(qs):
    return {"visiteurs": qs.values("visiteur").distinct().count(), "pages_vues": qs.count()}


# ── Enregistrement d'une page vue (public) ───────────────────

@extend_schema(
    tags=["Statistiques"],
    summary="Enregistrer une page vue (appelé par le front)",
    description=(
        "Appelé automatiquement par le site React à chaque changement de page. "
        "Aucune adresse IP n'est stockée : le visiteur est représenté par une empreinte anonyme "
        "qui change chaque jour. Les robots sont ignorés."
    ),
    request=SuiviSerializer,
    responses={204: None},
)
class SuiviView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []  # pas de session ni de CSRF : appel anonyme
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "suivi"

    def post(self, request):
        serializer = SuiviSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user_agent = request.META.get("HTTP_USER_AGENT", "")
        if not est_un_robot(user_agent):
            jour = timezone.localdate()
            donnees = serializer.validated_data
            PageVue.objects.create(
                chemin=donnees["chemin"],
                source=detecter_source(
                    donnees.get("referent", ""), donnees.get("utm_source", ""), request.get_host()
                ),
                appareil=detecter_appareil(user_agent),
                visiteur=empreinte_visiteur(adresse_ip(request), user_agent, jour),
                date=jour,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Statistiques (équipe) ────────────────────────────────────

@extend_schema(tags=["Statistiques"])
class StatistiquesViewSet(viewsets.ViewSet):
    permission_classes = [EstEquipe]

    @extend_schema(summary="Chiffres clés du tableau de bord", responses=TableauDeBordSerializer)
    @action(detail=False, methods=["get"], url_path="tableau-de-bord")
    def tableau_de_bord(self, request):
        from apps.articles.models import Article
        from apps.evenements.models import Evenement, InscriptionEvenement
        from apps.inscriptions.models import Adhesion

        aujourd_hui = timezone.localdate()
        trente = chiffres(PageVue.objects.filter(date__gt=aujourd_hui - timedelta(days=30)))
        precedent = PageVue.objects.filter(
            date__gt=aujourd_hui - timedelta(days=60), date__lte=aujourd_hui - timedelta(days=30)
        ).values("visiteur").distinct().count()
        evolution = round((trente["visiteurs"] - precedent) / precedent * 100, 1) if precedent else None

        return Response({
            "aujourd_hui": chiffres(PageVue.objects.filter(date=aujourd_hui)),
            "sept_jours": chiffres(PageVue.objects.filter(date__gt=aujourd_hui - timedelta(days=7))),
            "trente_jours": trente,
            "evolution_visiteurs_pct": evolution,
            "adhesions_a_traiter": Adhesion.objects.filter(statut=Adhesion.Statut.NOUVELLE).count(),
            "articles_a_relire": Article.objects.filter(statut=Article.Statut.RELECTURE).count(),
            "prochains_evenements": Evenement.objects.publies().a_venir().count(),
            "inscriptions_7_jours": InscriptionEvenement.objects.filter(
                created_at__gte=timezone.now() - timedelta(days=7)
            ).count(),
        })

    @extend_schema(
        summary="Courbe des visites par jour ou par mois",
        parameters=[
            PARAM_JOURS,
            OpenApiParameter(
                "regroupement", OpenApiTypes.STR, enum=["jour", "mois"],
                description="jour (défaut) : les N derniers jours. mois : les 12 derniers mois.",
            ),
        ],
        responses=PointSerieSerializer(many=True),
    )
    @action(detail=False, methods=["get"])
    def visites(self, request):
        aujourd_hui = timezone.localdate()
        if request.query_params.get("regroupement") == "mois":
            # 1er jour du mois, 11 mois avant le mois en cours (12 mois en tout)
            annee, mois_num = aujourd_hui.year, aujourd_hui.month - 11
            if mois_num <= 0:
                annee, mois_num = annee - 1, mois_num + 12
            debut = date(annee, mois_num, 1)
            lignes = (
                PageVue.objects.filter(date__gte=debut)
                .annotate(periode=TruncMonth("date"))
                .values("periode")
                .annotate(pages_vues=Count("id"), visiteurs=Count("visiteur", distinct=True))
            )
            par_periode = {ligne["periode"]: ligne for ligne in lignes}
            mois, courant = [], debut
            while courant <= aujourd_hui:
                mois.append(courant)
                courant = (courant + timedelta(days=32)).replace(day=1)
            periodes = mois
        else:
            jours = lire_jours(request)
            debut = aujourd_hui - timedelta(days=jours - 1)
            lignes = (
                PageVue.objects.filter(date__gte=debut)
                .values("date")
                .annotate(pages_vues=Count("id"), visiteurs=Count("visiteur", distinct=True))
            )
            par_periode = {ligne["date"]: ligne for ligne in lignes}
            periodes = [debut + timedelta(days=n) for n in range(jours)]

        # Les jours (ou mois) sans visite apparaissent à 0 : la courbe reste continue.
        serie = [
            {
                "periode": p,
                "visiteurs": par_periode.get(p, {}).get("visiteurs", 0),
                "pages_vues": par_periode.get(p, {}).get("pages_vues", 0),
            }
            for p in periodes
        ]
        return Response(PointSerieSerializer(serie, many=True).data)

    def _classement(self, request, champ, libelles=None, limite=10):
        debut = timezone.localdate() - timedelta(days=lire_jours(request) - 1)
        lignes = (
            PageVue.objects.filter(date__gte=debut)
            .values(champ)
            .annotate(pages_vues=Count("id"), visiteurs=Count("visiteur", distinct=True))
            .order_by("-pages_vues")[:limite]
        )
        libelles = libelles or {}
        donnees = [
            {
                "cle": ligne[champ],
                "libelle": libelles.get(ligne[champ], ligne[champ]),
                "visiteurs": ligne["visiteurs"],
                "pages_vues": ligne["pages_vues"],
            }
            for ligne in lignes
        ]
        return Response(LigneClassementSerializer(donnees, many=True).data)

    @extend_schema(summary="Pages les plus vues", parameters=[PARAM_JOURS], responses=LigneClassementSerializer(many=True))
    @action(detail=False, methods=["get"])
    def pages(self, request):
        return self._classement(request, "chemin")

    @extend_schema(
        summary="D'où viennent les visiteurs (Facebook, WhatsApp, Google…)",
        parameters=[PARAM_JOURS],
        responses=LigneClassementSerializer(many=True),
    )
    @action(detail=False, methods=["get"])
    def sources(self, request):
        return self._classement(request, "source", dict(PageVue.Source.choices))

    @extend_schema(summary="Mobile, tablette ou ordinateur", parameters=[PARAM_JOURS], responses=LigneClassementSerializer(many=True))
    @action(detail=False, methods=["get"])
    def appareils(self, request):
        return self._classement(request, "appareil", dict(PageVue.Appareil.choices))
