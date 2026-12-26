from rest_framework import serializers

from .models import User
from .permissions import est_administrateur


class MoiSerializer(serializers.ModelSerializer):
    """Profil de la personne connectée, utilisé par l'espace admin React."""

    nom_affiche = serializers.SerializerMethodField()
    role_libelle = serializers.CharField(source="get_role_display", read_only=True)
    est_administrateur = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "first_name", "last_name", "nom_affiche", "role", "role_libelle", "est_administrateur"]
        read_only_fields = fields

    def get_nom_affiche(self, obj) -> str:
        return obj.get_full_name() or obj.username

    def get_est_administrateur(self, obj) -> bool:
        return est_administrateur(obj)
