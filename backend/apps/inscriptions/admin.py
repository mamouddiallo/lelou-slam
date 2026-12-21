from django.contrib import admin
from django.utils.html import format_html
from unfold.admin import ModelAdmin
from unfold.decorators import display

from .models import Adhesion


@admin.register(Adhesion)
class AdhesionAdmin(ModelAdmin):
    list_display = ("nom", "type", "telephone_whatsapp", "sous_prefecture", "statut_badge", "statut", "created_at")
    list_filter = ("type", "statut", "sous_prefecture", "created_at")
    list_editable = ("statut",)
    search_fields = ("nom", "telephone", "sous_prefecture", "message")
    readonly_fields = ("created_at", "updated_at")
    date_hierarchy = "created_at"
    fieldsets = (
        ("La personne", {"fields": ("type", "nom", "telephone", "age", "sous_prefecture", "message", "accepte_contact")}),
        ("Suivi par l'équipe", {"fields": ("statut", "note_interne", "created_at", "updated_at")}),
    )

    @display(description="Téléphone")
    def telephone_whatsapp(self, obj):
        return format_html('<a href="{}" target="_blank">{}</a>', obj.lien_whatsapp, obj.telephone)

    @display(
        description="État",
        label={"Nouvelle": "danger", "Contactée": "warning", "Acceptée": "success", "Archivée": "info"},
    )
    def statut_badge(self, obj):
        return obj.get_statut_display()
