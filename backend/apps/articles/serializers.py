from rest_framework import serializers

from apps.accounts.permissions import est_administrateur

from .models import Article, Categorie


class CategorieSerializer(serializers.ModelSerializer):
    nombre_articles = serializers.IntegerField(read_only=True)

    class Meta:
        model = Categorie
        fields = ["id", "nom", "slug", "description", "ordre", "nombre_articles"]
        read_only_fields = ["id", "slug"]


class CategorieCourteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categorie
        fields = ["id", "nom", "slug"]


class ArticleListeSerializer(serializers.ModelSerializer):
    """Version légère pour les listes (cartes d'articles), sans le contenu complet."""

    categorie = CategorieCourteSerializer(read_only=True)
    auteur_nom = serializers.SerializerMethodField()
    temps_lecture = serializers.IntegerField(read_only=True)

    class Meta:
        model = Article
        fields = [
            "id",
            "titre",
            "slug",
            "chapo",
            "image_couverture",
            "categorie",
            "auteur_nom",
            "statut",
            "date_publication",
            "est_mis_en_avant",
            "temps_lecture",
        ]

    def get_auteur_nom(self, obj) -> str | None:
        return str(obj.auteur) if obj.auteur else None


class ArticleDetailSerializer(ArticleListeSerializer):
    """Version complète, aussi utilisée pour créer et modifier un article."""

    categorie_id = serializers.PrimaryKeyRelatedField(
        source="categorie",
        queryset=Categorie.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    statut_libelle = serializers.CharField(source="get_statut_display", read_only=True)

    class Meta(ArticleListeSerializer.Meta):
        fields = ArticleListeSerializer.Meta.fields + [
            "contenu",
            "categorie_id",
            "statut_libelle",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]

    def validate_statut(self, valeur):
        """Seul un administrateur peut publier un article."""
        user = self.context["request"].user
        if valeur == Article.Statut.PUBLIE and not est_administrateur(user):
            raise serializers.ValidationError(
                "Seul un administrateur peut publier. Soumettez l'article en relecture."
            )
        return valeur

    def validate_est_mis_en_avant(self, valeur):
        user = self.context["request"].user
        if valeur and not est_administrateur(user):
            raise serializers.ValidationError("Seul un administrateur peut mettre un article en avant.")
        return valeur
