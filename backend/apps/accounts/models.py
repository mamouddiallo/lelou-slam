from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Utilisateur de l'espace admin Lelou Slam."""

    class Role(models.TextChoices):
        ADMIN = "admin", "Administrateur"
        SECRETAIRE = "secretaire", "Secrétaire"
        REDACTEUR = "redacteur", "Rédacteur"

    role = models.CharField(
        "rôle",
        max_length=20,
        choices=Role.choices,
        default=Role.REDACTEUR,
    )
    telephone = models.CharField("téléphone", max_length=20, blank=True)

    class Meta:
        verbose_name = "utilisateur"
        verbose_name_plural = "utilisateurs"

    def __str__(self):
        return self.get_full_name() or self.username
