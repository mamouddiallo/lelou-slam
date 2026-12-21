from rest_framework import serializers

from apps.evenements.models import normaliser_telephone

from .models import Adhesion


class AdhesionPubliqueSerializer(serializers.ModelSerializer):
    """Formulaire « Rejoindre Lelou Slam » rempli par le public."""

    # Piège à robots : champ invisible dans le formulaire, doit rester vide.
    site_web = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = Adhesion
        fields = [
            "id",
            "type",
            "nom",
            "telephone",
            "age",
            "sous_prefecture",
            "message",
            "accepte_contact",
            "site_web",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_site_web(self, valeur):
        if valeur:
            raise serializers.ValidationError("Requête refusée.")
        return valeur

    def validate_age(self, valeur):
        if valeur is not None and not 8 <= valeur <= 99:
            raise serializers.ValidationError("Âge invalide.")
        return valeur

    def validate_accepte_contact(self, valeur):
        if not valeur:
            raise serializers.ValidationError(
                "Merci d'accepter d'être contacté, sinon nous ne pourrons pas vous répondre."
            )
        return valeur

    def validate(self, attrs):
        attrs.pop("site_web", None)
        telephone = normaliser_telephone(attrs["telephone"])
        if Adhesion.objects.filter(telephone=telephone, type=attrs["type"]).exists():
            raise serializers.ValidationError(
                {"telephone": "Vous êtes déjà inscrit pour ce choix. Nous vous recontacterons bientôt."}
            )
        attrs["telephone"] = telephone
        return attrs


class AdhesionEquipeSerializer(serializers.ModelSerializer):
    """Vue complète pour l'espace admin : l'équipe peut changer le statut et la note."""

    type_libelle = serializers.CharField(source="get_type_display", read_only=True)
    statut_libelle = serializers.CharField(source="get_statut_display", read_only=True)
    lien_whatsapp = serializers.CharField(read_only=True)

    class Meta:
        model = Adhesion
        fields = [
            "id",
            "type",
            "type_libelle",
            "nom",
            "telephone",
            "lien_whatsapp",
            "age",
            "sous_prefecture",
            "message",
            "accepte_contact",
            "statut",
            "statut_libelle",
            "note_interne",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [f for f in fields if f not in ("statut", "note_interne")]
