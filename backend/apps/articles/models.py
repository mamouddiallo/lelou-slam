import math

from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


def slug_unique(instance, texte, modele, defaut):
    base = slugify(texte)[:150] or defaut
    slug, n = base, 2
    while modele.objects.filter(slug=slug).exclude(pk=instance.pk).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


class Categorie(models.Model):
    nom = models.CharField("nom", max_length=80, unique=True)
    slug = models.SlugField("slug", max_length=100, unique=True, blank=True)
    description = models.CharField("description", max_length=255, blank=True)
    ordre = models.PositiveIntegerField("ordre d'affichage", default=0)

    class Meta:
        verbose_name = "catégorie"
        verbose_name_plural = "catégories"
        ordering = ["ordre", "nom"]

    def __str__(self):
        return self.nom

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slug_unique(self, self.nom, Categorie, "categorie")
        super().save(*args, **kwargs)


class ArticleQuerySet(models.QuerySet):
    def publies(self):
        """Articles visibles par le public : publiés et dont la date de publication est passée."""
        return self.filter(statut=Article.Statut.PUBLIE, date_publication__lte=timezone.now())


class Article(models.Model):
    class Statut(models.TextChoices):
        BROUILLON = "brouillon", "Brouillon"
        RELECTURE = "relecture", "En relecture"
        PUBLIE = "publie", "Publié"

    titre = models.CharField("titre", max_length=180)
    slug = models.SlugField("slug", max_length=200, unique=True, blank=True)
    chapo = models.CharField(
        "chapô",
        max_length=300,
        blank=True,
        help_text="Résumé de 1 ou 2 phrases, affiché sur les cartes et pour le partage.",
    )
    contenu = models.TextField("contenu")
    image_couverture = models.ImageField(
        "image de couverture", upload_to="articles/%Y/%m/", blank=True, null=True
    )
    categorie = models.ForeignKey(
        Categorie,
        verbose_name="catégorie",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="articles",
    )

    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.BROUILLON)
    date_publication = models.DateTimeField(
        "date de publication",
        blank=True,
        null=True,
        help_text="Remplie automatiquement à la publication. Une date future programme la parution.",
    )
    est_mis_en_avant = models.BooleanField("mis en avant", default=False, help_text="Affiché en grand sur l'accueil.")

    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="auteur",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="articles",
    )
    created_at = models.DateTimeField("créé le", auto_now_add=True)
    updated_at = models.DateTimeField("modifié le", auto_now=True)

    objects = ArticleQuerySet.as_manager()

    class Meta:
        verbose_name = "article"
        verbose_name_plural = "articles"
        ordering = ["-date_publication", "-created_at"]
        indexes = [models.Index(fields=["statut", "date_publication"])]

    def __str__(self):
        return self.titre

    @property
    def temps_lecture(self):
        """Temps de lecture estimé en minutes (environ 200 mots par minute)."""
        return max(1, math.ceil(len(self.contenu.split()) / 200))

    @property
    def est_visible(self):
        return (
            self.statut == self.Statut.PUBLIE
            and self.date_publication is not None
            and self.date_publication <= timezone.now()
        )

    def publier(self):
        self.statut = self.Statut.PUBLIE
        if self.date_publication is None:
            self.date_publication = timezone.now()
        self.save()

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slug_unique(self, self.titre, Article, "article")
        if self.statut == self.Statut.PUBLIE and self.date_publication is None:
            self.date_publication = timezone.now()
        super().save(*args, **kwargs)
