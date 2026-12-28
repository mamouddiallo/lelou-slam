"""Vues techniques : santé du serveur et pages du site React en production."""

from django.conf import settings
from django.http import FileResponse, Http404, JsonResponse
from django.views.decorators.cache import never_cache


def sante(request):
    """
    Réponse instantanée, sans toucher la base : sert au contrôle de santé de Render
    et au service gratuit qui « réveille » le serveur toutes les 10 minutes.
    La base Neon peut ainsi rester endormie quand personne ne visite le site.
    """
    return JsonResponse({"statut": "ok"})


@never_cache
def application_react(request, chemin=""):
    """
    En production, Django sert aussi le site React (une seule adresse, pas de CORS).
    Les fichiers (JS, CSS, images) sont servis par WhiteNoise ; toutes les autres
    adresses (/evenements/…, /admin/…) renvoient index.html et React affiche la bonne page.
    """
    index = settings.FRONTEND_DIST / "index.html" if settings.FRONTEND_DIST else None
    if not index or not index.exists():
        raise Http404("Le site React n'est pas construit sur ce serveur.")
    return FileResponse(index.open("rb"), content_type="text/html; charset=utf-8")
