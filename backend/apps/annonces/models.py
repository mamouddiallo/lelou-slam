from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify


class AnnonceQuerySet(models.QuerySet):
    def visibles(self):
        """Annonces que le public peut voir : publiées, déjà parues et non expirées."""
        maintenant = timezone.now()
        return self.filter(
            est_publiee=True,
            date_publication__lte=maintenant,
        ).filter(Q(date_expiration__isnull=True) | Q(date_expiration__gt=maintenant))


class Annonce(models.Model):
    titre = models.CharField("titre", max_length=150)
    slug = models.SlugField("slug", max_length=170, unique=True, blank=True)
    contenu = models.TextField("contenu")
    image = models.ImageField("image", upload_to="annonces/%Y/%m/", blank=True, null=True)
    lien = models.URLField(
        "lien",
        blank=True,
        help_text="Lien facultatif : formulaire d'inscription, page d'un événement…",
    )

    est_epinglee = models.BooleanField(
        "épinglée",
        default=False,
        help_text="Affichée en bandeau en haut de toutes les pages du site.",
    )
    est_publiee = models.BooleanField("publiée", default=True)
    date_publication = models.DateTimeField("date de publication", default=timezone.now)
    date_expiration = models.DateTimeField(
        "date d'expiration",
        blank=True,
        null=True,
        help_text="Laisser vide pour une annonce sans fin.",
    )

    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="auteur",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="annonces",
    )
    created_at = models.DateTimeField("créée le", auto_now_add=True)
    updated_at = models.DateTimeField("modifiée le", auto_now=True)

    objects = AnnonceQuerySet.as_manager()

    class Meta:
        verbose_name = "annonce"
        verbose_name_plural = "annonces"
        ordering = ["-est_epinglee", "-date_publication"]
        indexes = [
            models.Index(fields=["est_publiee", "date_publication"]),
        ]

    def __str__(self):
        return self.titre

    @property
    def est_active(self):
        maintenant = timezone.now()
        return (
            self.est_publiee
            and self.date_publication <= maintenant
            and (self.date_expiration is None or self.date_expiration > maintenant)
        )

    def _generer_slug_unique(self):
        base = slugify(self.titre)[:150] or "annonce"
        slug, n = base, 2
        while Annonce.objects.filter(slug=slug).exclude(pk=self.pk).exists():
            slug = f"{base}-{n}"
            n += 1
        return slug

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._generer_slug_unique()
        super().save(*args, **kwargs)
