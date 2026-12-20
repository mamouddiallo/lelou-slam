from rest_framework import serializers

from .models import Annonce


class AnnonceSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.SerializerMethodField()
    est_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = Annonce
        fields = [
            "id",
            "titre",
            "slug",
            "contenu",
            "image",
            "lien",
            "est_epinglee",
            "est_publiee",
            "date_publication",
            "date_expiration",
            "est_active",
            "auteur_nom",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]

    def get_auteur_nom(self, obj) -> str | None:
        return str(obj.auteur) if obj.auteur else None

    def validate(self, attrs):
        debut = attrs.get("date_publication", getattr(self.instance, "date_publication", None))
        fin = attrs.get("date_expiration", getattr(self.instance, "date_expiration", None))
        if debut and fin and fin <= debut:
            raise serializers.ValidationError(
                {"date_expiration": "La date d'expiration doit être après la date de publication."}
            )
        return attrs
