import re

from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator
from django.db import models
from django.utils.text import slugify

TAILLE_MAX_AUDIO_MO = 10


def valider_taille_audio(fichier):
    if fichier.size > TAILLE_MAX_AUDIO_MO * 1024 * 1024:
        raise ValidationError(f"Fichier audio trop lourd ({TAILLE_MAX_AUDIO_MO} Mo maximum).")


class TalentQuerySet(models.QuerySet):
    def publies(self):
        return self.filter(est_publie=True, accord_publication=True)


class Talent(models.Model):
    # ── Identité ───────────────────────────────────────
    nom_scene = models.CharField("nom de scène", max_length=80)
    nom_complet = models.CharField(
        "nom complet",
        max_length=120,
        blank=True,
        help_text="Usage interne uniquement : jamais affiché sur le site public.",
    )
    slug = models.SlugField("slug", max_length=100, unique=True, blank=True)
    photo = models.ImageField("photo", upload_to="talents/", blank=True, null=True)
    sous_prefecture = models.CharField("sous-préfecture", max_length=80, blank=True)

    # ── Présentation ───────────────────────────────────
    citation = models.CharField(
        "citation",
        max_length=200,
        blank=True,
        help_text="Un vers fort, affiché au dos de la carte du talent.",
    )
    bio = models.TextField("biographie", blank=True)
    lien_facebook = models.URLField("Facebook", blank=True)
    lien_instagram = models.URLField("Instagram", blank=True)
    lien_youtube = models.URLField("YouTube", blank=True)
    lien_tiktok = models.URLField("TikTok", blank=True)

    # ── Publication ────────────────────────────────────
    accord_publication = models.BooleanField(
        "accord de publication",
        default=False,
        help_text="Le talent (ou ses parents s'il est mineur) accepte que sa fiche, sa photo "
        "et ses extraits soient publiés sur le site.",
    )
    est_publie = models.BooleanField("publié", default=False)
    est_mis_en_avant = models.BooleanField("mis en avant", default=False, help_text="Affiché sur l'accueil.")
    ordre = models.PositiveIntegerField("ordre d'affichage", default=0)
    created_at = models.DateTimeField("créé le", auto_now_add=True)
    updated_at = models.DateTimeField("modifié le", auto_now=True)

    objects = TalentQuerySet.as_manager()

    class Meta:
        verbose_name = "talent"
        verbose_name_plural = "talents"
        ordering = ["ordre", "nom_scene"]

    def __str__(self):
        return self.nom_scene

    def clean(self):
        if self.est_publie and not self.accord_publication:
            raise ValidationError(
                {"est_publie": "Impossible de publier sans l'accord de publication du talent."}
            )

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.nom_scene)[:80] or "talent"
            slug, n = base, 2
            while Talent.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{n}"
                n += 1
            self.slug = slug
        super().save(*args, **kwargs)


class Extrait(models.Model):
    class Type(models.TextChoices):
        AUDIO = "audio", "Audio"
        VIDEO = "video", "Vidéo (lien)"
        TEXTE = "texte", "Texte écrit"

    talent = models.ForeignKey(Talent, verbose_name="talent", on_delete=models.CASCADE, related_name="extraits")
    titre = models.CharField("titre", max_length=150)
    type = models.CharField("type", max_length=10, choices=Type.choices)
    fichier_audio = models.FileField(
        "fichier audio",
        upload_to="talents/audio/%Y/",
        blank=True,
        null=True,
        validators=[FileExtensionValidator(["mp3", "m4a", "ogg", "wav"]), valider_taille_audio],
        help_text=f"MP3, M4A, OGG ou WAV, {TAILLE_MAX_AUDIO_MO} Mo maximum.",
    )
    lien_video = models.URLField("lien vidéo", blank=True, help_text="YouTube ou Facebook.")
    texte = models.TextField("texte", blank=True)
    ordre = models.PositiveIntegerField("ordre", default=0)
    created_at = models.DateTimeField("ajouté le", auto_now_add=True)

    class Meta:
        verbose_name = "extrait"
        verbose_name_plural = "extraits"
        ordering = ["ordre", "created_at"]

    def __str__(self):
        return f"{self.titre} – {self.talent.nom_scene}"

    def clean(self):
        manquant = {
            self.Type.AUDIO: ("fichier_audio", "Ajoutez un fichier audio."),
            self.Type.VIDEO: ("lien_video", "Ajoutez le lien de la vidéo."),
            self.Type.TEXTE: ("texte", "Écrivez le texte."),
        }.get(self.type)
        if manquant and not getattr(self, manquant[0]):
            raise ValidationError({manquant[0]: manquant[1]})

    @property
    def video_embed(self):
        """Adresse à mettre dans un <iframe> pour les vidéos YouTube, sinon None."""
        if not self.lien_video:
            return None
        trouve = re.search(r"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/shorts/)([\w-]{11})", self.lien_video)
        return f"https://www.youtube.com/embed/{trouve.group(1)}" if trouve else None
