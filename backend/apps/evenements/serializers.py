from rest_framework import serializers

from .models import Evenement, InscriptionEvenement, PhotoEvenement, normaliser_telephone


class PhotoEvenementSerializer(serializers.ModelSerializer):
    class Meta:
        model = PhotoEvenement
        fields = ["id", "image", "legende", "ordre", "created_at"]
        read_only_fields = ["id", "created_at"]


class EvenementListeSerializer(serializers.ModelSerializer):
    """Version légère pour les listes (cartes d'événements)."""

    type_libelle = serializers.CharField(source="get_type_display", read_only=True)
    est_passe = serializers.BooleanField(read_only=True)
    inscription_possible = serializers.BooleanField(read_only=True)
    places_restantes = serializers.IntegerField(read_only=True, allow_null=True)
    nombre_photos = serializers.IntegerField(read_only=True)

    class Meta:
        model = Evenement
        fields = [
            "id",
            "titre",
            "slug",
            "type",
            "type_libelle",
            "lieu",
            "date_debut",
            "date_fin",
            "image_couverture",
            "est_passe",
            "inscription_possible",
            "places_restantes",
            "nombre_photos",
        ]


class EvenementListeEquipeSerializer(EvenementListeSerializer):
    """Liste pour l'espace admin : on voit aussi si l'événement est publié."""

    class Meta(EvenementListeSerializer.Meta):
        fields = EvenementListeSerializer.Meta.fields + ["est_publie"]


class EvenementDetailSerializer(serializers.ModelSerializer):
    """Version complète : avant (infos, inscription) et après (retour, photos)."""

    type_libelle = serializers.CharField(source="get_type_display", read_only=True)
    est_passe = serializers.BooleanField(read_only=True)
    inscription_possible = serializers.BooleanField(read_only=True)
    nombre_inscrits = serializers.IntegerField(read_only=True)
    places_restantes = serializers.IntegerField(read_only=True, allow_null=True)
    photos = PhotoEvenementSerializer(many=True, read_only=True)

    class Meta:
        model = Evenement
        fields = [
            "id",
            "titre",
            "slug",
            "type",
            "type_libelle",
            "description",
            "lieu",
            "date_debut",
            "date_fin",
            "image_couverture",
            "inscriptions_ouvertes",
            "places_max",
            "date_limite_inscription",
            "est_passe",
            "inscription_possible",
            "nombre_inscrits",
            "places_restantes",
            "compte_rendu",
            "nombre_participants",
            "lien_video",
            "photos",
            "est_publie",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]

    def validate(self, attrs):
        debut = attrs.get("date_debut", getattr(self.instance, "date_debut", None))
        fin = attrs.get("date_fin", getattr(self.instance, "date_fin", None))
        if debut and fin and fin < debut:
            raise serializers.ValidationError({"date_fin": "La fin doit être après le début."})
        return attrs


class InscriptionPubliqueSerializer(serializers.ModelSerializer):
    """Formulaire d'inscription rempli par le public."""

    # Piège à robots : champ invisible dans le formulaire, doit rester vide.
    site_web = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = InscriptionEvenement
        fields = ["id", "nom", "telephone", "age", "sous_prefecture", "role", "message", "statut", "site_web"]
        read_only_fields = ["id", "statut"]

    def validate_site_web(self, valeur):
        if valeur:
            raise serializers.ValidationError("Requête refusée.")
        return valeur

    def validate_age(self, valeur):
        if valeur is not None and not 8 <= valeur <= 99:
            raise serializers.ValidationError("Âge invalide.")
        return valeur

    def validate(self, attrs):
        attrs.pop("site_web", None)
        evenement = self.context["evenement"]
        telephone = normaliser_telephone(attrs["telephone"])
        if evenement.inscriptions.filter(telephone=telephone).exists():
            raise serializers.ValidationError(
                {"telephone": "Ce numéro est déjà inscrit à cet événement."}
            )
        attrs["telephone"] = telephone
        return attrs


class InscriptionEquipeSerializer(serializers.ModelSerializer):
    """Vue complète des inscrits pour l'espace admin."""

    role_libelle = serializers.CharField(source="get_role_display", read_only=True)
    statut_libelle = serializers.CharField(source="get_statut_display", read_only=True)
    lien_whatsapp = serializers.CharField(read_only=True)

    class Meta:
        model = InscriptionEvenement
        fields = [
            "id",
            "nom",
            "telephone",
            "lien_whatsapp",
            "age",
            "sous_prefecture",
            "role",
            "role_libelle",
            "message",
            "statut",
            "statut_libelle",
            "created_at",
        ]
        read_only_fields = [f for f in fields if f != "statut"]
