from django.db import models

from apps.evenements.models import normaliser_telephone, valider_telephone


class Adhesion(models.Model):
    """Une personne qui veut rejoindre Lelou Slam (bénévole, slameur, atelier…)."""

    class Type(models.TextChoices):
        BENEVOLE = "benevole", "Devenir bénévole"
        SLAMEUR = "slameur", "Monter sur scène (slameur)"
        ATELIER = "atelier", "Participer aux ateliers d'écriture"
        INFORMATION = "information", "Être tenu informé"

    class Statut(models.TextChoices):
        NOUVELLE = "nouvelle", "Nouvelle"
        CONTACTEE = "contactee", "Contactée"
        ACCEPTEE = "acceptee", "Acceptée"
        ARCHIVEE = "archivee", "Archivée"

    # ── Rempli par la personne ─────────────────────────
    type = models.CharField("je veux…", max_length=20, choices=Type.choices)
    nom = models.CharField("nom complet", max_length=120)
    telephone = models.CharField("téléphone (WhatsApp)", max_length=20, validators=[valider_telephone])
    age = models.PositiveSmallIntegerField("âge", blank=True, null=True)
    sous_prefecture = models.CharField("sous-préfecture", max_length=80, blank=True)
    message = models.TextField("message", blank=True)
    accepte_contact = models.BooleanField(
        "accepte d'être contacté",
        default=False,
        help_text="La personne accepte d'être contactée par WhatsApp ou téléphone.",
    )

    # ── Suivi par l'équipe ─────────────────────────────
    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.NOUVELLE)
    note_interne = models.TextField("note interne", blank=True, help_text="Visible uniquement par l'équipe.")
    created_at = models.DateTimeField("reçue le", auto_now_add=True)
    updated_at = models.DateTimeField("modifiée le", auto_now=True)

    class Meta:
        verbose_name = "adhésion"
        verbose_name_plural = "adhésions"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["telephone", "type"], name="adhesion_unique_par_type")
        ]

    def __str__(self):
        return f"{self.nom} – {self.get_type_display()}"

    def save(self, *args, **kwargs):
        self.telephone = normaliser_telephone(self.telephone)
        super().save(*args, **kwargs)

    @property
    def lien_whatsapp(self):
        return f"https://wa.me/{self.telephone.lstrip('+')}"
