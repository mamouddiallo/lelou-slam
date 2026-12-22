from django.db.models import Count, Q
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import SAFE_METHODS, BasePermission
from rest_framework.response import Response

from apps.accounts.permissions import (
    EstEquipeOuLectureSeule,
    est_administrateur,
    est_membre_equipe,
)

from .models import Article, Categorie
from .serializers import ArticleDetailSerializer, ArticleListeSerializer, CategorieSerializer


class PeutModifierArticle(BasePermission):
    """
    Un administrateur peut tout modifier.
    Un autre membre de l'équipe ne modifie que SES articles, et seulement tant qu'ils ne sont pas publiés.
    """

    message = "Vous ne pouvez modifier que vos propres articles non publiés."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        if est_administrateur(request.user):
            return True
        return obj.auteur_id == request.user.id and obj.statut != Article.Statut.PUBLIE


class EstAdministrateur(BasePermission):
    message = "Réservé aux administrateurs."

    def has_permission(self, request, view):
        return est_administrateur(request.user)


class EstAdministrateurOuLectureSeule(BasePermission):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or est_administrateur(request.user)


# ── Catégories ───────────────────────────────────────────────

@extend_schema(tags=["Articles"])
@extend_schema_view(
    list=extend_schema(summary="Lister les catégories"),
    retrieve=extend_schema(summary="Détail d'une catégorie"),
    create=extend_schema(summary="Créer une catégorie (admin)"),
    update=extend_schema(summary="Modifier une catégorie (admin)"),
    partial_update=extend_schema(summary="Modifier partiellement une catégorie (admin)"),
    destroy=extend_schema(summary="Supprimer une catégorie (admin)"),
)
class CategorieViewSet(viewsets.ModelViewSet):
    serializer_class = CategorieSerializer
    permission_classes = [EstAdministrateurOuLectureSeule]
    lookup_field = "slug"
    pagination_class = None  # peu de catégories : tout en une fois

    def get_queryset(self):
        maintenant = timezone.now()
        return Categorie.objects.annotate(
            nombre_articles=Count(
                "articles",
                filter=Q(articles__statut=Article.Statut.PUBLIE, articles__date_publication__lte=maintenant),
            )
        )


# ── Articles ─────────────────────────────────────────────────

@extend_schema(tags=["Articles"])
@extend_schema_view(
    list=extend_schema(
        summary="Lister les articles",
        parameters=[OpenApiParameter("categorie", OpenApiTypes.STR, description="Slug de la catégorie")],
    ),
    retrieve=extend_schema(summary="Lire un article"),
    create=extend_schema(summary="Écrire un article (équipe)"),
    update=extend_schema(summary="Modifier un article (auteur ou admin)"),
    partial_update=extend_schema(summary="Modifier partiellement un article (auteur ou admin)"),
    destroy=extend_schema(summary="Supprimer un article (auteur ou admin)"),
)
class ArticleViewSet(viewsets.ModelViewSet):
    """
    Public : uniquement les articles publiés.
    Rédacteur / secrétaire : les articles publiés + ses propres brouillons et articles en relecture.
    Administrateur : tous les articles.
    """

    permission_classes = [EstEquipeOuLectureSeule, PeutModifierArticle]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    lookup_field = "slug"
    filterset_fields = ["statut", "est_mis_en_avant"]
    search_fields = ["titre", "chapo", "contenu"]
    ordering_fields = ["date_publication", "created_at", "titre"]

    def get_serializer_class(self):
        return ArticleListeSerializer if self.action == "list" else ArticleDetailSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Article.objects.select_related("categorie", "auteur")
        if est_administrateur(user):
            pass
        elif est_membre_equipe(user):
            qs = qs.filter(Q(pk__in=Article.objects.publies()) | Q(auteur=user))
        else:
            qs = qs.publies()
        categorie = self.request.query_params.get("categorie")
        if categorie:
            qs = qs.filter(categorie__slug=categorie)
        return qs

    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user)

    # ── Circuit de validation ─────────────────────────────
    @extend_schema(summary="Soumettre un article en relecture (auteur)", request=None, responses=ArticleDetailSerializer)
    @action(detail=True, methods=["post"])
    def soumettre(self, request, slug=None):
        article = self.get_object()
        if article.auteur_id != request.user.id and not est_administrateur(request.user):
            return Response({"detail": "Seul l'auteur peut soumettre cet article."}, status=status.HTTP_403_FORBIDDEN)
        if article.statut != Article.Statut.BROUILLON:
            return Response({"detail": "Seul un brouillon peut être soumis."}, status=status.HTTP_400_BAD_REQUEST)
        article.statut = Article.Statut.RELECTURE
        article.save()
        return Response(self.get_serializer(article).data)

    @extend_schema(summary="Publier un article (admin)", request=None, responses=ArticleDetailSerializer)
    @action(detail=True, methods=["post"], permission_classes=[EstAdministrateur])
    def publier(self, request, slug=None):
        article = self.get_object()
        article.publier()
        return Response(self.get_serializer(article).data)

    @extend_schema(summary="Dépublier un article : retour en brouillon (admin)", request=None, responses=ArticleDetailSerializer)
    @action(detail=True, methods=["post"], permission_classes=[EstAdministrateur])
    def depublier(self, request, slug=None):
        article = self.get_object()
        article.statut = Article.Statut.BROUILLON
        article.save()
        return Response(self.get_serializer(article).data)

    @extend_schema(summary="Articles en attente de relecture (admin)", responses=ArticleListeSerializer(many=True))
    @action(detail=False, methods=["get"], url_path="a-relire", permission_classes=[EstAdministrateur])
    def a_relire(self, request):
        qs = self.get_queryset().filter(statut=Article.Statut.RELECTURE).order_by("updated_at")
        page = self.paginate_queryset(qs)
        return self.get_paginated_response(ArticleListeSerializer(page, many=True, context={"request": request}).data)
