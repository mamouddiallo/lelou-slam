"""
Stockage des fichiers envoyés (photos, sons) sur Cloudinary, en production.

Pourquoi : sur l'offre gratuite de Render, le disque du serveur est effacé à chaque
redémarrage. Les photos et les sons doivent donc vivre ailleurs.

Le nom enregistré en base contient le type Cloudinary, pour savoir construire l'adresse :
    image/lelou-slam/annonces/casting_k3f9a2.jpg
    video/lelou-slam/talents/audio/brume_7c1d0e.mp3   (Cloudinary range les sons avec les vidéos)
    raw/lelou-slam/divers/document_a1b2c3.pdf

Activé seulement si la variable CLOUDINARY_URL existe (voir settings.py).
En local et pendant les tests, Django garde son stockage sur disque habituel.
"""

import os
import secrets
from pathlib import PurePosixPath
from urllib.request import urlopen

import cloudinary
import cloudinary.uploader
import cloudinary.utils
from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible

DOSSIER = "lelou-slam"
EXTENSIONS_IMAGE = {"jpg", "jpeg", "png", "gif", "webp", "avif", "heic", "svg", "bmp", "tif", "tiff"}
EXTENSIONS_VIDEO = {"mp3", "m4a", "ogg", "oga", "wav", "aac", "flac", "mp4", "mov", "webm"}


def type_cloudinary(nom: str) -> str:
    extension = PurePosixPath(nom).suffix.lower().lstrip(".")
    if extension in EXTENSIONS_IMAGE:
        return "image"
    if extension in EXTENSIONS_VIDEO:
        return "video"
    return "raw"


def decouper(nom_enregistre: str):
    """« image/lelou-slam/a/b_x.jpg » → ("image", "lelou-slam/a/b_x", "jpg")."""
    type_ressource, _, reste = nom_enregistre.partition("/")
    chemin = PurePosixPath(reste)
    extension = chemin.suffix.lstrip(".")
    if type_ressource == "raw":  # les fichiers bruts gardent leur extension dans l'identifiant
        return type_ressource, reste, extension
    return type_ressource, str(chemin.with_suffix("")), extension


@deconstructible
class StockageCloudinary(Storage):
    def _save(self, name, content):
        type_ressource = type_cloudinary(name)
        chemin = PurePosixPath(name)
        # Suffixe aléatoire : deux photos « photo.jpg » ne s'écrasent jamais
        base = f"{DOSSIER}/{chemin.parent}/{chemin.stem}_{secrets.token_hex(3)}".replace("/./", "/")
        identifiant = f"{base}{chemin.suffix.lower()}" if type_ressource == "raw" else base
        content.seek(0)
        cloudinary.uploader.upload(
            content,
            public_id=identifiant,
            resource_type=type_ressource,
            overwrite=False,
            use_filename=False,
            unique_filename=False,
        )
        extension = chemin.suffix.lower()
        return f"{type_ressource}/{identifiant}" + ("" if type_ressource == "raw" else extension)

    def url(self, name):
        if not name:
            return ""
        type_ressource, identifiant, extension = decouper(name)
        options = {"resource_type": type_ressource, "secure": True}
        if type_ressource != "raw" and extension:
            options["format"] = extension
        return cloudinary.utils.cloudinary_url(identifiant, **options)[0]

    def delete(self, name):
        if not name:
            return
        type_ressource, identifiant, _ = decouper(name)
        cloudinary.uploader.destroy(identifiant, resource_type=type_ressource, invalidate=True)

    def exists(self, name):
        # Les noms sont rendus uniques à l'envoi : pas besoin d'interroger Cloudinary
        return False

    def _open(self, name, mode="rb"):
        # Adresse https construite par le SDK Cloudinary (jamais fournie par un visiteur)
        with urlopen(self.url(name), timeout=30) as reponse:  # nosec B310
            return ContentFile(reponse.read(), name=name)

    def size(self, name):
        return len(self._open(name).read())

    def get_available_name(self, name, max_length=None):
        return name


def configurer(url: str):
    """Lit CLOUDINARY_URL (cloudinary://clé:secret@nom-du-compte), la forme donnée par le tableau de bord Cloudinary."""
    os.environ["CLOUDINARY_URL"] = url
    cloudinary.reset_config()
    cloudinary.config(secure=True)
