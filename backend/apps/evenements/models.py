import re

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


def normaliser_telephone(valeur):
    """
    Met tous les numéros au même format international, pour éviter les doublons
    et avoir des liens WhatsApp qui fonctionnent :
      '620 00 00 00'       -> '+224620000000'  (numéro guinéen local : +224 ajouté)
      '00224 620 00 00 00' -> '+224620000000'
      '224620000000'       -> '+224620000000'
      '+33 6 12 34 56 78'  -> '+33612345678'   (numéro étranger : gardé tel quel)
    """
    numero = re.sub(r"[\s.\-()]", "", valeur or "")
    if numero.startswith("00"):
        numero = "+" + numero[2:]
    if re.fullmatch(r"\d{9}", numero):
        numero = "+224" + numero
    elif re.fullmatch(r"224\d{9}", numero):
        numero = "+" + numero
    return numero


MESSAGE_INDICATIF = "Ajoute l'indicatif du pays. Exemple : +225 07 58 50 48 22."


def valider_telephone(valeur):
    """
    Après normalisation, le numéro doit être international (+ et 8 à 15 chiffres),
    sinon le lien WhatsApp ne fonctionnerait pas.
    Les numéros guinéens locaux (9 chiffres) reçoivent +224 automatiquement ;
    un numéro étranger écrit sans indicatif (ex. 07 58 50 48 22) est refusé avec un message clair.
    """
    numero = normaliser_telephone(valeur)
    if re.fullmatch(r"\+\d{8,15}", numero):
        return
    if re.fullmatch(r"\d{8,15}", numero):
        raise ValidationError(MESSAGE_INDICATIF)
    raise ValidationError("Numéro de téléphone invalide. Exemple : 620 00 00 00 ou +224 620 00 00 00.")


class EvenementQuerySet(models.QuerySet):
    def publies(self):
        return self.filter(est_publie=True)

    def a_venir(self):
        return self.filter(date_debut__gte=timezone.now()).order_by("date_debut")

    def passes(self):
        return self.filter(date_debut__lt=timezone.now()).order_by("-date_debut")


class Evenement(models.Model):
    class Type(models.TextChoices):
        SCENE_OUVERTE = "scene_ouverte", "Scène ouverte"
        ATELIER = "atelier", "Atelier d'écriture"
        COMPETITION = "competition", "Compétition"
        INTERVENTION = "intervention", "Intervention scolaire"
        AUTRE = "autre", "Autre"

    # ── Avant l'événement ──────────────────────────────
    titre = models.CharField("titre", max_length=150)
    slug = models.SlugField("slug", max_length=170, unique=True, blank=True)
    type = models.CharField("type", max_length=20, choices=Type.choices, default=Type.SCENE_OUVERTE)
    description = models.TextField("description")
    lieu = models.CharField("lieu", max_length=200, help_text="Ex. Maison des jeunes de Lélouma")
    date_debut = models.DateTimeField("début")
    date_fin = models.DateTimeField("fin", blank=True, null=True)
    image_couverture = models.ImageField(
        "image de couverture", upload_to="evenements/couvertures/%Y/", blank=True, null=True
    )

    # ── Inscriptions ───────────────────────────────────
    inscriptions_ouvertes = models.BooleanField("inscriptions ouvertes", default=True)
    places_max = models.PositiveIntegerField(
        "places maximum", blank=True, null=True, help_text="Laisser vide = places illimitées."
    )
    date_limite_inscription = models.DateTimeField("date limite d'inscription", blank=True, null=True)

    # ── Après l'événement (retour) ─────────────────────
    compte_rendu = models.TextField("compte rendu", blank=True)
    nombre_participants = models.PositiveIntegerField("nombre de participants", blank=True, null=True)
    lien_video = models.URLField("lien vidéo", blank=True, help_text="YouTube, Facebook…")

    # ── Gestion ────────────────────────────────────────
    est_publie = models.BooleanField("publié", default=True)
    auteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name="auteur",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="evenements",
    )
    created_at = models.DateTimeField("créé le", auto_now_add=True)
    updated_at = models.DateTimeField("modifié le", auto_now=True)

    objects = EvenementQuerySet.as_manager()

    class Meta:
        verbose_name = "événement"
        verbose_name_plural = "événements"
        ordering = ["-date_debut"]
        indexes = [models.Index(fields=["est_publie", "date_debut"])]

    def __str__(self):
        return f"{self.titre} ({self.date_debut:%d/%m/%Y})"

    def clean(self):
        if self.date_fin and self.date_debut and self.date_fin < self.date_debut:
            raise ValidationError({"date_fin": "La fin doit être après le début."})

    # ── Propriétés utiles ──────────────────────────────
    @property
    def est_passe(self):
        return self.date_debut < timezone.now()

    @property
    def nombre_inscrits(self):
        """Inscrits confirmés (hors liste d'attente et annulations)."""
        return self.inscriptions.filter(statut=InscriptionEvenement.Statut.CONFIRMEE).count()

    @property
    def places_restantes(self):
        if self.places_max is None:
            return None
        return max(self.places_max - self.nombre_inscrits, 0)

    @property
    def inscription_possible(self):
        if not (self.est_publie and self.inscriptions_ouvertes) or self.est_passe:
            return False
        if self.date_limite_inscription and timezone.now() > self.date_limite_inscription:
            return False
        return True

    def _generer_slug_unique(self):
        base = slugify(self.titre)[:150] or "evenement"
        slug, n = base, 2
        while Evenement.objects.filter(slug=slug).exclude(pk=self.pk).exists():
            slug = f"{base}-{n}"
            n += 1
        return slug

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._generer_slug_unique()
        super().save(*args, **kwargs)


class InscriptionEvenement(models.Model):
    class Role(models.TextChoices):
        SPECTATEUR = "spectateur", "Spectateur"
        SLAMEUR = "slameur", "Slameur (je monte sur scène)"

    class Statut(models.TextChoices):
        CONFIRMEE = "confirmee", "Confirmée"
        ATTENTE = "attente", "Liste d'attente"
        ANNULEE = "annulee", "Annulée"

    evenement = models.ForeignKey(
        Evenement, verbose_name="événement", on_delete=models.CASCADE, related_name="inscriptions"
    )
    nom = models.CharField("nom complet", max_length=120)
    telephone = models.CharField(
        "téléphone (WhatsApp)", max_length=20, validators=[valider_telephone]
    )
    age = models.PositiveSmallIntegerField("âge", blank=True, null=True)
    sous_prefecture = models.CharField("sous-préfecture", max_length=80, blank=True)
    role = models.CharField("rôle", max_length=20, choices=Role.choices, default=Role.SPECTATEUR)
    message = models.TextField("message", blank=True)
    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.CONFIRMEE)
    created_at = models.DateTimeField("inscrit le", auto_now_add=True)

    class Meta:
        verbose_name = "inscription"
        verbose_name_plural = "inscriptions"
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["evenement", "telephone"], name="inscription_unique_par_telephone"
            )
        ]

    def __str__(self):
        return f"{self.nom} – {self.evenement.titre}"

    def save(self, *args, **kwargs):
        self.telephone = normaliser_telephone(self.telephone)
        super().save(*args, **kwargs)

    @property
    def lien_whatsapp(self):
        return f"https://wa.me/{self.telephone.lstrip('+')}"


class PhotoEvenement(models.Model):
    evenement = models.ForeignKey(
        Evenement, verbose_name="événement", on_delete=models.CASCADE, related_name="photos"
    )
    image = models.ImageField("image", upload_to="evenements/photos/%Y/%m/")
    legende = models.CharField("légende", max_length=200, blank=True)
    ordre = models.PositiveIntegerField("ordre", default=0)
    created_at = models.DateTimeField("ajoutée le", auto_now_add=True)

    class Meta:
        verbose_name = "photo"
        verbose_name_plural = "photos"
        ordering = ["ordre", "created_at"]

    def __str__(self):
        return self.legende or f"Photo {self.pk} – {self.evenement.titre}"
