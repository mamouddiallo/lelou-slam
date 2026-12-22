from rest_framework import serializers


class SuiviSerializer(serializers.Serializer):
    """Envoyé par le front React à chaque changement de page."""

    chemin = serializers.CharField(max_length=300, help_text="Ex. /evenements/scene-ouverte-de-janvier")
    referent = serializers.CharField(
        max_length=500, required=False, allow_blank=True, help_text="La valeur de document.referrer"
    )
    utm_source = serializers.CharField(
        max_length=30, required=False, allow_blank=True, help_text="Paramètre ?utm_source= du lien partagé"
    )

    def validate_chemin(self, valeur):
        if not valeur.startswith("/"):
            raise serializers.ValidationError("Le chemin doit commencer par « / ».")
        return valeur.split("?")[0].split("#")[0][:300]


class PointSerieSerializer(serializers.Serializer):
    periode = serializers.DateField()
    visiteurs = serializers.IntegerField()
    pages_vues = serializers.IntegerField()


class LigneClassementSerializer(serializers.Serializer):
    cle = serializers.CharField()
    libelle = serializers.CharField()
    visiteurs = serializers.IntegerField()
    pages_vues = serializers.IntegerField()


class ChiffresPeriodeSerializer(serializers.Serializer):
    visiteurs = serializers.IntegerField()
    pages_vues = serializers.IntegerField()


class TableauDeBordSerializer(serializers.Serializer):
    aujourd_hui = ChiffresPeriodeSerializer()
    sept_jours = ChiffresPeriodeSerializer()
    trente_jours = ChiffresPeriodeSerializer()
    evolution_visiteurs_pct = serializers.FloatField(
        allow_null=True, help_text="Évolution des visiteurs sur 30 jours par rapport aux 30 jours d'avant"
    )
    adhesions_a_traiter = serializers.IntegerField()
    articles_a_relire = serializers.IntegerField()
    prochains_evenements = serializers.IntegerField()
    inscriptions_7_jours = serializers.IntegerField()
