from django.contrib import admin
from unfold.admin import ModelAdmin

from .models import PageVue


@admin.register(PageVue)
class PageVueAdmin(ModelAdmin):
    """Consultation seule : les visites sont enregistrées automatiquement par le site."""

    list_display = ("chemin", "source", "appareil", "date", "created_at")
    list_filter = ("source", "appareil", "date")
    search_fields = ("chemin",)
    date_hierarchy = "date"

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
