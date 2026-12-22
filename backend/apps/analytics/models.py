import hashlib
from urllib.parse import urlparse

from django.conf import settings
from django.db import models
from django.utils import timezone

ROBOTS = ("bot", "crawl", "spider", "slurp", "preview", "facebookexternalhit", "headless", "lighthouse")


def detecter_source(referent="", utm_source="", hote_site=""):
    """Devine d'où vient le visiteur : facebook, whatsapp, google… ou direct."""
    if utm_source:
        return utm_source.strip().lower()[:30]
    domaine = (urlparse(referent).netloc or "").lower()
    if not domaine or (hote_site and domaine.split(":")[0] == hote_site.split(":")[0]):
        return PageVue.Source.DIRECT
    correspondances = [
        (("facebook.", "fb.", "fb.me"), PageVue.Source.FACEBOOK),
        (("whatsapp.", "wa.me"), PageVue.Source.WHATSAPP),
        (("google.",), PageVue.Source.GOOGLE),
        (("instagram.",), PageVue.Source.INSTAGRAM),
        (("tiktok.",), PageVue.Source.TIKTOK),
        (("youtube.", "youtu.be"), PageVue.Source.YOUTUBE),
    ]
    for motifs, source in correspondances:
        if any(m in domaine for m in motifs):
            return source
    return PageVue.Source.AUTRE


def detecter_appareil(user_agent=""):
    ua = (user_agent or "").lower()
    if "ipad" in ua or "tablet" in ua:
        return PageVue.Appareil.TABLETTE
    if "mobi" in ua or "android" in ua or "iphone" in ua:
        return PageVue.Appareil.MOBILE
    return PageVue.Appareil.ORDINATEUR


def est_un_robot(user_agent=""):
    ua = (user_agent or "").lower()
    return not ua or any(r in ua for r in ROBOTS)


def empreinte_visiteur(ip, user_agent, jour):
    """
    Identifiant anonyme d'un visiteur pour UNE journée : impossible de retrouver l'IP,
    et il change chaque jour (on compte les visiteurs uniques sans suivre personne).
    """
    brut = f"{ip}|{user_agent}|{jour.isoformat()}|{settings.SECRET_KEY}"
    return hashlib.sha256(brut.encode()).hexdigest()[:32]


class PageVue(models.Model):
    class Source(models.TextChoices):
        DIRECT = "direct", "Accès direct"
        FACEBOOK = "facebook", "Facebook"
        WHATSAPP = "whatsapp", "WhatsApp"
        GOOGLE = "google", "Google"
        INSTAGRAM = "instagram", "Instagram"
        TIKTOK = "tiktok", "TikTok"
        YOUTUBE = "youtube", "YouTube"
        AUTRE = "autre", "Autre site"

    class Appareil(models.TextChoices):
        MOBILE = "mobile", "Mobile"
        TABLETTE = "tablette", "Tablette"
        ORDINATEUR = "ordinateur", "Ordinateur"

    chemin = models.CharField("page", max_length=300)
    source = models.CharField("source", max_length=30, default=Source.DIRECT)
    appareil = models.CharField("appareil", max_length=15, choices=Appareil.choices, default=Appareil.MOBILE)
    visiteur = models.CharField("visiteur (anonyme)", max_length=32, db_index=True)
    date = models.DateField("jour", default=timezone.localdate, db_index=True)
    created_at = models.DateTimeField("vue le", auto_now_add=True)

    class Meta:
        verbose_name = "page vue"
        verbose_name_plural = "pages vues"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["date", "chemin"])]

    def __str__(self):
        return f"{self.chemin} ({self.date:%d/%m/%Y})"
