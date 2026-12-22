from django.contrib import admin
from unfold.admin import ModelAdmin, StackedInline
from unfold.decorators import display

from .models import Extrait, Talent


class ExtraitInline(StackedInline):
    model = Extrait
    extra = 0
    fields = ("titre", "type", "fichier_audio", "lien_video", "texte", "ordre")


@admin.register(Talent)
class TalentAdmin(ModelAdmin):
    list_display = ("nom_scene", "sous_prefecture", "accord", "statut", "est_mis_en_avant", "ordre")
    list_filter = ("est_publie", "accord_publication", "est_mis_en_avant", "sous_prefecture")
    list_editable = ("ordre",)
    search_fields = ("nom_scene", "nom_complet", "bio")
    readonly_fields = ("slug", "created_at", "updated_at")
    inlines = [ExtraitInline]
    fieldsets = (
        ("Identité", {"fields": ("nom_scene", "nom_complet", "slug", "photo", "sous_prefecture")}),
        ("Présentation", {"fields": ("citation", "bio")}),
        ("Réseaux sociaux", {"fields": ("lien_facebook", "lien_instagram", "lien_youtube", "lien_tiktok")}),
        ("Publication", {"fields": ("accord_publication", "est_publie", "est_mis_en_avant", "ordre", "created_at", "updated_at")}),
    )

    @display(description="Accord", label={"Oui": "success", "Non": "danger"})
    def accord(self, obj):
        return "Oui" if obj.accord_publication else "Non"

    @display(description="Statut", label={"En ligne": "success", "Hors ligne": "warning"})
    def statut(self, obj):
        return "En ligne" if obj.est_publie and obj.accord_publication else "Hors ligne"
