from django.contrib import admin
from django.utils.html import format_html
from unfold.admin import ModelAdmin, TabularInline
from unfold.decorators import display

from .models import Evenement, InscriptionEvenement, PhotoEvenement


class PhotoInline(TabularInline):
    model = PhotoEvenement
    extra = 1
    fields = ("image", "legende", "ordre")


class InscriptionInline(TabularInline):
    model = InscriptionEvenement
    extra = 0
    fields = ("nom", "telephone", "role", "statut", "created_at")
    readonly_fields = ("created_at",)
    show_change_link = True


@admin.register(Evenement)
class EvenementAdmin(ModelAdmin):
    list_display = ("titre", "type", "date_debut", "lieu", "periode", "inscrits", "est_publie")
    list_filter = ("type", "est_publie", "inscriptions_ouvertes", "date_debut")
    search_fields = ("titre", "description", "lieu")
    readonly_fields = ("slug", "auteur", "created_at", "updated_at")
    date_hierarchy = "date_debut"
    inlines = [InscriptionInline, PhotoInline]
    fieldsets = (
        ("Avant l'événement", {"fields": ("titre", "slug", "type", "description", "lieu", "date_debut", "date_fin", "image_couverture")}),
        ("Inscriptions", {"fields": ("inscriptions_ouvertes", "places_max", "date_limite_inscription")}),
        ("Après l'événement (retour)", {"fields": ("compte_rendu", "nombre_participants", "lien_video")}),
        ("Publication", {"fields": ("est_publie", "auteur", "created_at", "updated_at")}),
    )

    @display(description="Période", label={"À venir": "info", "Passé": "warning"})
    def periode(self, obj):
        return "Passé" if obj.est_passe else "À venir"

    @display(description="Inscrits")
    def inscrits(self, obj):
        if obj.places_max:
            return f"{obj.nombre_inscrits} / {obj.places_max}"
        return obj.nombre_inscrits

    def save_model(self, request, obj, form, change):
        if not obj.auteur_id:
            obj.auteur = request.user
        super().save_model(request, obj, form, change)


@admin.register(InscriptionEvenement)
class InscriptionEvenementAdmin(ModelAdmin):
    list_display = ("nom", "evenement", "telephone_whatsapp", "role", "statut", "created_at")
    list_filter = ("statut", "role", "evenement")
    list_editable = ("statut",)
    search_fields = ("nom", "telephone", "sous_prefecture")
    readonly_fields = ("created_at",)

    @display(description="Téléphone")
    def telephone_whatsapp(self, obj):
        return format_html('<a href="{}" target="_blank">{}</a>', obj.lien_whatsapp, obj.telephone)
