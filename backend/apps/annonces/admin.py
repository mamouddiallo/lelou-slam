from django.contrib import admin
from unfold.admin import ModelAdmin
from unfold.decorators import display

from .models import Annonce


@admin.register(Annonce)
class AnnonceAdmin(ModelAdmin):
    list_display = ("titre", "statut", "est_epinglee", "date_publication", "date_expiration", "auteur")
    list_filter = ("est_epinglee", "est_publiee", "date_publication")
    list_editable = ("est_epinglee",)
    search_fields = ("titre", "contenu")
    readonly_fields = ("slug", "auteur", "created_at", "updated_at")
    date_hierarchy = "date_publication"
    fieldsets = (
        ("Contenu", {"fields": ("titre", "slug", "contenu", "image", "lien")}),
        ("Publication", {"fields": ("est_publiee", "est_epinglee", "date_publication", "date_expiration")}),
        ("Informations", {"fields": ("auteur", "created_at", "updated_at")}),
    )

    @display(description="Statut", label={"En ligne": "success", "Hors ligne": "warning"})
    def statut(self, obj):
        return "En ligne" if obj.est_active else "Hors ligne"

    def save_model(self, request, obj, form, change):
        if not obj.auteur_id:
            obj.auteur = request.user
        super().save_model(request, obj, form, change)
