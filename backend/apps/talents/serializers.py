from rest_framework import serializers

from .models import Extrait, Talent


class ExtraitSerializer(serializers.ModelSerializer):
    type_libelle = serializers.CharField(source="get_type_display", read_only=True)
    video_embed = serializers.CharField(read_only=True, allow_null=True)

    class Meta:
        model = Extrait
        fields = [
            "id",
            "titre",
            "type",
            "type_libelle",
            "fichier_audio",
            "lien_video",
            "video_embed",
            "texte",
            "ordre",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        champ_requis = {
            Extrait.Type.AUDIO: ("fichier_audio", "Ajoutez un fichier audio."),
            Extrait.Type.VIDEO: ("lien_video", "Ajoutez le lien de la vidéo."),
            Extrait.Type.TEXTE: ("texte", "Écrivez le texte."),
        }.get(attrs.get("type"))
        if champ_requis and not attrs.get(champ_requis[0]):
            raise serializers.ValidationError({champ_requis[0]: champ_requis[1]})
        return attrs


class TalentListeSerializer(serializers.ModelSerializer):
    """Version légère pour la grille de cartes."""

    nombre_extraits = serializers.IntegerField(read_only=True)

    class Meta:
        model = Talent
        fields = [
            "id",
            "nom_scene",
            "slug",
            "photo",
            "citation",
            "sous_prefecture",
            "est_mis_en_avant",
            "nombre_extraits",
        ]


class TalentListeEquipeSerializer(TalentListeSerializer):
    """Liste pour l'espace admin : publication et accord du talent."""

    class Meta(TalentListeSerializer.Meta):
        fields = TalentListeSerializer.Meta.fields + ["est_publie", "accord_publication"]


class TalentDetailSerializer(serializers.ModelSerializer):
    """Fiche publique complète, avec les extraits."""

    extraits = ExtraitSerializer(many=True, read_only=True)

    class Meta:
        model = Talent
        fields = [
            "id",
            "nom_scene",
            "slug",
            "photo",
            "sous_prefecture",
            "citation",
            "bio",
            "lien_facebook",
            "lien_instagram",
            "lien_youtube",
            "lien_tiktok",
            "est_mis_en_avant",
            "extraits",
        ]


class TalentEquipeSerializer(TalentDetailSerializer):
    """Fiche complète pour l'équipe : ajoute les champs internes et de publication."""

    class Meta(TalentDetailSerializer.Meta):
        fields = TalentDetailSerializer.Meta.fields + [
            "nom_complet",
            "accord_publication",
            "est_publie",
            "ordre",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]

    def validate(self, attrs):
        publie = attrs.get("est_publie", getattr(self.instance, "est_publie", False))
        accord = attrs.get("accord_publication", getattr(self.instance, "accord_publication", False))
        if publie and not accord:
            raise serializers.ValidationError(
                {"est_publie": "Impossible de publier sans l'accord de publication du talent."}
            )
        return attrs
