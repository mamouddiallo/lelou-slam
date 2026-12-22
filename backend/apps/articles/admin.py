from django.contrib import admin, messages
from unfold.admin import ModelAdmin
from unfold.decorators import action, display

from .models import Article, Categorie


@admin.register(Categorie)
class CategorieAdmin(ModelAdmin):
    list_display = ("nom", "slug", "ordre")
    list_editable = ("ordre",)
    prepopulated_fields = {"slug": ("nom",)}
    search_fields = ("nom",)


@admin.register(Article)
class ArticleAdmin(ModelAdmin):
    list_display = ("titre", "categorie", "auteur", "statut_badge", "date_publication", "est_mis_en_avant")
    list_filter = ("statut", "categorie", "est_mis_en_avant", "date_publication")
    search_fields = ("titre", "chapo", "contenu")
    readonly_fields = ("slug", "auteur", "created_at", "updated_at")
    date_hierarchy = "date_publication"
    actions = ["publier_selection", "depublier_selection"]
    fieldsets = (
        ("Article", {"fields": ("titre", "slug", "categorie", "chapo", "contenu", "image_couverture")}),
        ("Publication", {"fields": ("statut", "date_publication", "est_mis_en_avant")}),
        ("Informations", {"fields": ("auteur", "created_at", "updated_at")}),
    )

    @display(
        description="Statut",
        label={"Brouillon": "info", "En relecture": "warning", "Publié": "success"},
    )
    def statut_badge(self, obj):
        return obj.get_statut_display()

    @action(description="Publier les articles sélectionnés")
    def publier_selection(self, request, queryset):
        for article in queryset:
            article.publier()
        self.message_user(request, f"{queryset.count()} article(s) publié(s).", messages.SUCCESS)

    @action(description="Repasser en brouillon")
    def depublier_selection(self, request, queryset):
        n = queryset.update(statut=Article.Statut.BROUILLON)
        self.message_user(request, f"{n} article(s) repassé(s) en brouillon.", messages.SUCCESS)

    def save_model(self, request, obj, form, change):
        if not obj.auteur_id:
            obj.auteur = request.user
        super().save_model(request, obj, form, change)
