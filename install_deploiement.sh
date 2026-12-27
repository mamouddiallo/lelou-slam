#!/bin/bash
# Mise en ligne gratuite : Render (site + API), Neon (PostgreSQL), Cloudinary (photos et sons)
set -e
cd ~/workspace/lelou-slam
test -f frontend/src/admin/pages/Talents.tsx || { echo "Installe d abord les parties 1 et 2 de l admin"; exit 1; }

# ── Réglages de production (settings.py, urls.py, requirements.txt) ──
python3 - <<'FIN_PATCH'
"""Prépare settings.py et urls.py pour la production (idempotent)."""
import sys

def remplacer(s, ancien, nouveau, fichier):
    if nouveau in s:
        return s
    assert ancien in s, f"Code inattendu dans {fichier} : {ancien[:60]!r}"
    return s.replace(ancien, nouveau, 1)

# ── settings.py ──
p = "backend/config/settings.py"
s = open(p, encoding="utf-8").read()
s = remplacer(s, '''ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "0.0.0.0"])
''', '''ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "0.0.0.0"])

# Production (Render) : PRODUCTION=true. Render donne aussi l'adresse publique du service.
PRODUCTION = env.bool("PRODUCTION", default=False)
RENDER_EXTERNAL_HOSTNAME = env("RENDER_EXTERNAL_HOSTNAME", default="")
if RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)
''', p)
s = remplacer(s, '''MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",''', '''MIDDLEWARE = [
    "config.middleware.SanteMiddleware",  # /api/sante/ : réponse immédiate (Render, réveil)
    "corsheaders.middleware.CorsMiddleware",''', p)
s = remplacer(s, '''    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions''', '''    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",  # fichiers statiques + site React en production
    "django.contrib.sessions''', p)
s = remplacer(s, '''if env("POSTGRES_DB", default=None):
    DATABASES = {''', '''if env("DATABASE_URL", default=None):
    # Production : une seule adresse fournie par l'hébergeur de la base (Neon)
    DATABASES = {"default": env.db_url("DATABASE_URL")}
    DATABASES["default"]["CONN_MAX_AGE"] = 60
    DATABASES["default"]["CONN_HEALTH_CHECKS"] = True  # la base Neon s'endort : on vérifie la connexion
elif env("POSTGRES_DB", default=None):
    DATABASES = {''', p)
s = remplacer(s, '''MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"
''', '''MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"
        if PRODUCTION
        else "django.contrib.staticfiles.storage.StaticFilesStorage"
    },
}

# Photos et sons sur Cloudinary dès que CLOUDINARY_URL est fourni (disque de Render effacé à chaque redémarrage)
CLOUDINARY_URL = env("CLOUDINARY_URL", default="")
if CLOUDINARY_URL:
    from config.stockage import configurer

    configurer(CLOUDINARY_URL)
    STORAGES["default"] = {"BACKEND": "config.stockage.StockageCloudinary"}

# Site React construit (npm run build), servi par Django en production
FRONTEND_DIST = Path(env("FRONTEND_DIST")) if env("FRONTEND_DIST", default="") else None
if FRONTEND_DIST and FRONTEND_DIST.exists():
    WHITENOISE_ROOT = FRONTEND_DIST
    WHITENOISE_INDEX_FILE = True
    # Fichiers de Vite (assets/index-AbC123xy.js) : mis en cache un an par les navigateurs
    WHITENOISE_IMMUTABLE_FILE_TEST = r"^.+[.-][0-9A-Za-z_-]{8,}\\.\\w+$"
''', p)
s = remplacer(s, '''    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
''', '''    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    # Derrière le proxy de Render : la vraie adresse du visiteur est la dernière ajoutée
    "NUM_PROXIES": 1 if PRODUCTION else None,
''', p)
if "SECURE_PROXY_SSL_HEADER" not in s:
    s = s.rstrip("\n") + '''


# ──────────────────────────────────────────────────────────────
# Production : HTTPS, cookies sécurisés, journaux
# ──────────────────────────────────────────────────────────────

CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=[])
if RENDER_EXTERNAL_HOSTNAME:
    CSRF_TRUSTED_ORIGINS.append(f"https://{RENDER_EXTERNAL_HOSTNAME}")

if PRODUCTION:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 3600  # 1 h pour commencer ; à augmenter avec un vrai domaine
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "WARNING"},
    "loggers": {"django.request": {"handlers": ["console"], "level": "ERROR", "propagate": False}},
}
'''
open(p, "w", encoding="utf-8").write(s)

# ── urls.py ──
p = "backend/config/urls.py"
s = open(p, encoding="utf-8").read()
s = remplacer(s, '''from django.urls import include, path
''', '''from django.urls import include, path, re_path
''', p)
s = remplacer(s, '''from apps.accounts.views import MoiView
''', '''from apps.accounts.views import MoiView
from config.views import application_react, sante
''', p)
s = remplacer(s, '''    # Admin Django de secours
''', '''    # Santé du serveur (Render, service de réveil)
    path("api/sante/", sante, name="sante"),

    # Admin Django de secours
''', p)
s = remplacer(s, '''# Sert les photos uploadées en développement
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
''', '''# Sert les photos uploadées en développement
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Production : toutes les autres adresses affichent le site React (il gère ses pages lui-même)
if settings.FRONTEND_DIST:
    urlpatterns += [re_path(r"^(?!api/|django-admin/|static/|media/).*$", application_react, name="react")]
''', p)
open(p, "w", encoding="utf-8").write(s)

# ── requirements.txt ──
p = "backend/requirements.txt"
s = open(p, encoding="utf-8").read()
for ligne in ["gunicorn==27.0.1", "whitenoise==6.12.0", "cloudinary==1.49.0"]:
    if ligne.split("==")[0] + "==" not in s:
        s = s.rstrip("\n") + "\n" + ligne + "\n"
open(p, "w", encoding="utf-8").write(s)
print("Réglages de production appliqués")
FIN_PATCH

# ── Nouveaux fichiers ──
mkdir -p backend/config
cat > backend/config/stockage.py <<'FIN_FICHIER'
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
FIN_FICHIER

mkdir -p backend/config
cat > backend/config/views.py <<'FIN_FICHIER'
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
FIN_FICHIER

mkdir -p backend/config
cat > backend/config/middleware.py <<'FIN_FICHIER'
from django.http import JsonResponse


class SanteMiddleware:
    """
    Répond à /api/sante/ avant tout le reste (contrôle du nom de domaine, redirection HTTPS, base).
    Les contrôles de santé de Render et le service de réveil n'échouent donc jamais pour une
    question d'adresse, et la base Neon n'est pas réveillée inutilement.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path == "/api/sante/":
            return JsonResponse({"statut": "ok"})
        return self.get_response(request)
FIN_FICHIER

mkdir -p backend/apps/accounts/management
touch backend/apps/accounts/management/__init__.py

mkdir -p backend/apps/accounts/management/commands
touch backend/apps/accounts/management/commands/__init__.py

mkdir -p backend/apps/accounts/management/commands
cat > backend/apps/accounts/management/commands/creer_admin.py <<'FIN_FICHIER'
"""
Crée (ou met à jour) le compte administrateur à partir des variables d'environnement.

Sur l'offre gratuite de Render, il n'y a pas de terminal sur le serveur :
cette commande est lancée à chaque démarrage. Sans les variables, elle ne fait rien.

    DJANGO_ADMIN_USERNAME  identifiant
    DJANGO_ADMIN_PASSWORD  mot de passe (12 caractères minimum)
    DJANGO_ADMIN_EMAIL     facultatif
"""

import os

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Crée ou met à jour l'administrateur depuis DJANGO_ADMIN_USERNAME / DJANGO_ADMIN_PASSWORD."

    def handle(self, *args, **options):
        identifiant = os.environ.get("DJANGO_ADMIN_USERNAME", "").strip()
        mot_de_passe = os.environ.get("DJANGO_ADMIN_PASSWORD", "")
        if not identifiant or not mot_de_passe:
            self.stdout.write("creer_admin : variables absentes, rien à faire.")
            return
        if len(mot_de_passe) < 12:
            raise CommandError("DJANGO_ADMIN_PASSWORD doit faire au moins 12 caractères.")

        User = get_user_model()
        utilisateur, cree = User.objects.get_or_create(username=identifiant)
        try:
            validate_password(mot_de_passe, utilisateur)
        except ValidationError as erreur:
            raise CommandError("Mot de passe refusé : " + " ".join(erreur.messages)) from erreur

        # Le mot de passe n'est réécrit que s'il a changé (les autres sessions restent valides)
        if cree or not utilisateur.check_password(mot_de_passe):
            utilisateur.set_password(mot_de_passe)
        utilisateur.email = os.environ.get("DJANGO_ADMIN_EMAIL", utilisateur.email)
        utilisateur.role = User.Role.ADMIN
        utilisateur.is_staff = True
        utilisateur.is_superuser = True
        utilisateur.is_active = True
        utilisateur.save()
        self.stdout.write(self.style.SUCCESS(f"creer_admin : « {identifiant} » {'créé' if cree else 'à jour'}."))
FIN_FICHIER

mkdir -p backend/apps/accounts
cat > backend/apps/accounts/tests_production.py <<'FIN_FICHIER'
"""Réglages de production : admin créé sans terminal, santé, stockage Cloudinary, site React."""

import io
import os
import tempfile
from pathlib import Path
from unittest import mock

from django.core.files.base import ContentFile
from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import clear_url_caches

from apps.accounts.models import User
from config import stockage


class CreerAdminTests(TestCase):
    def lancer(self, **variables):
        sortie = io.StringIO()
        with mock.patch.dict(os.environ, variables, clear=False):
            call_command("creer_admin", stdout=sortie)
        return sortie.getvalue()

    def test_sans_variables_ne_fait_rien(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            call_command("creer_admin", stdout=io.StringIO())
        self.assertFalse(User.objects.exists())

    def test_cree_puis_met_a_jour(self):
        self.lancer(DJANGO_ADMIN_USERNAME="mamadou", DJANGO_ADMIN_PASSWORD="Lelou-Slam-2027!")
        admin = User.objects.get(username="mamadou")
        self.assertTrue(admin.is_superuser and admin.is_staff)
        self.assertEqual(admin.role, User.Role.ADMIN)
        self.assertTrue(admin.check_password("Lelou-Slam-2027!"))
        # Relancé à chaque démarrage : pas de doublon, nouveau mot de passe pris en compte
        self.assertIn("à jour", self.lancer(DJANGO_ADMIN_USERNAME="mamadou", DJANGO_ADMIN_PASSWORD="Nouveau-Mot-2027!"))
        self.assertEqual(User.objects.count(), 1)
        self.assertTrue(User.objects.get(username="mamadou").check_password("Nouveau-Mot-2027!"))

    def test_mot_de_passe_trop_court_refuse(self):
        with self.assertRaises(CommandError):
            self.lancer(DJANGO_ADMIN_USERNAME="mamadou", DJANGO_ADMIN_PASSWORD="court")


class SanteTests(SimpleTestCase):
    def test_sante_repond_sans_base(self):
        reponse = self.client.get("/api/sante/")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.json(), {"statut": "ok"})


class StockageCloudinaryTests(SimpleTestCase):
    def setUp(self):
        stockage.configurer("cloudinary://cle:secret@lelou")
        self.s = stockage.StockageCloudinary()

    def test_type_selon_extension(self):
        self.assertEqual(stockage.type_cloudinary("a/photo.JPG"), "image")
        self.assertEqual(stockage.type_cloudinary("talents/audio/son.mp3"), "video")
        self.assertEqual(stockage.type_cloudinary("doc.pdf"), "raw")

    @mock.patch("config.stockage.cloudinary.uploader.upload")
    def test_photo_envoyee_avec_nom_unique(self, envoi):
        nom = self.s.save("annonces/2026/photo.jpg", ContentFile(b"x", name="photo.jpg"))
        self.assertRegex(nom, r"^image/lelou-slam/annonces/2026/photo_[0-9a-f]{6}\.jpg$")
        identifiant = envoi.call_args.kwargs["public_id"]
        self.assertEqual(envoi.call_args.kwargs["resource_type"], "image")
        self.assertEqual(f"image/{identifiant}.jpg", nom)
        self.assertEqual(self.s.url(nom), f"https://res.cloudinary.com/lelou/image/upload/v1/{identifiant}.jpg")

    @mock.patch("config.stockage.cloudinary.uploader.upload")
    def test_son_range_avec_les_videos(self, envoi):
        nom = self.s.save("talents/audio/brume.mp3", ContentFile(b"x", name="brume.mp3"))
        self.assertTrue(nom.startswith("video/lelou-slam/talents/audio/brume_"))
        self.assertEqual(envoi.call_args.kwargs["resource_type"], "video")
        self.assertIn("/video/upload/", self.s.url(nom))
        self.assertTrue(self.s.url(nom).endswith(".mp3"))

    @mock.patch("config.stockage.cloudinary.uploader.destroy")
    def test_suppression(self, destruction):
        self.s.delete("image/lelou-slam/annonces/photo_abc123.jpg")
        destruction.assert_called_once_with("lelou-slam/annonces/photo_abc123", resource_type="image", invalidate=True)

    def test_nom_vide(self):
        self.assertEqual(self.s.url(""), "")


class SiteReactTests(SimpleTestCase):
    """En production, Django renvoie index.html pour les pages du site React."""

    def setUp(self):
        self.dossier = Path(tempfile.mkdtemp())
        (self.dossier / "index.html").write_text("<!doctype html><title>Lelou Slam</title>", encoding="utf-8")

    def page(self, adresse):
        import importlib

        import config.urls

        with override_settings(FRONTEND_DIST=self.dossier):
            clear_url_caches()
            importlib.reload(config.urls)
            try:
                return self.client.get(adresse)
            finally:
                pass

    def tearDown(self):
        import importlib

        import config.urls

        clear_url_caches()
        importlib.reload(config.urls)

    def test_pages_react(self):
        for adresse in ["/evenements/scene-ouverte", "/admin/adhesions", "/talents"]:
            with self.subTest(adresse=adresse):
                reponse = self.page(adresse)
                self.assertEqual(reponse.status_code, 200)
                self.assertIn(b"Lelou Slam", b"".join(reponse.streaming_content))

    def test_api_non_interceptee(self):
        self.assertEqual(self.page("/api/sante/").json(), {"statut": "ok"})
        self.assertEqual(self.page("/api/nexiste-pas/").status_code, 404)
FIN_FICHIER

mkdir -p frontend/src/lib
cat > frontend/src/lib/media.ts <<'FIN_FICHIER'
/**
 * Adresse d'une photo ou d'un son renvoyée par l'API.
 * - En local, Django renvoie http://localhost:8000/media/… (ou http://backend:8000/media/… dans Docker) :
 *   on garde seulement /media/…, que Vite renvoie vers Django.
 * - En ligne, les fichiers sont sur Cloudinary (https://res.cloudinary.com/…) : l'adresse est gardée telle quelle.
 */
export function urlMedia(url: string | null | undefined) {
  if (!url) return null;
  try {
    const adresse = new URL(url, window.location.origin);
    return adresse.pathname.startsWith("/media/") ? adresse.pathname : adresse.href;
  } catch {
    return url;
  }
}

/** Initiales pour les fiches sans photo : « La Voix du Fouta » → « LV ». */
export function initiales(nom: string) {
  return nom
    .split(/\s+/)
    .filter((mot) => mot.length > 2 || /^[A-Z]/.test(mot))
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase())
    .join("");
}
FIN_FICHIER

mkdir -p frontend/src/api
cat > frontend/src/api/client.ts <<'FIN_FICHIER'
/**
 * Client HTTP minimal basé sur fetch (intégré au navigateur : 0 Ko à télécharger).
 * Les adresses sont relatives (/api/…) : en développement, Vite les renvoie vers Django.
 *
 * - `api`      : site public, toujours anonyme (un admin connecté voit le site comme un visiteur)
 * - `creerClient(jeton)` : utilisé par l'espace admin pour envoyer le jeton de connexion
 */

export class ErreurApi extends Error {
  constructor(
    public statut: number,
    public donnees: unknown,
  ) {
    super(`Erreur API ${statut}`);
  }
}

export type Parametres = Record<string, string | number | boolean | undefined>;

export interface FournisseurJeton {
  /** Jeton d'accès actuel (ou null si personne n'est connecté) */
  lire: () => string | null;
  /** Tente d'obtenir un nouveau jeton quand l'ancien a expiré ; renvoie false si impossible */
  rafraichir: () => Promise<boolean>;
}

interface Options {
  corps?: unknown;
  formulaire?: FormData; // envoi de fichiers (images, audio) : multipart/form-data
  parametres?: Parametres;
  brut?: boolean; // renvoie la Response telle quelle (téléchargement de fichiers)
}

export function creerClient(jeton?: FournisseurJeton) {
  async function requete<T>(methode: string, chemin: string, options: Options = {}, deuxiemeEssai = false): Promise<{ statut: number; donnees: T; reponse: Response }> {
    const url = new URL(`/api${chemin}`, window.location.origin);
    Object.entries(options.parametres ?? {}).forEach(([cle, valeur]) => {
      if (valeur !== undefined && valeur !== "") url.searchParams.set(cle, String(valeur));
    });

    const entetes: Record<string, string> = {};
    if (options.corps !== undefined) entetes["Content-Type"] = "application/json";
    const acces = jeton?.lire();
    if (acces) entetes.Authorization = `Bearer ${acces}`;

    const controleur = new AbortController();
    // 3G, ou serveur gratuit qui se réveille (jusqu'à 1 min) : on attend, mais pas indéfiniment.
    // Plus longtemps pour envoyer des photos ou un son.
    const minuteur = setTimeout(() => controleur.abort(), options.formulaire ? 120000 : 60000);
    let reponse: Response;
    try {
      reponse = await fetch(url, {
        method: methode,
        headers: entetes,
        body: options.formulaire ?? (options.corps !== undefined ? JSON.stringify(options.corps) : undefined),
        signal: controleur.signal,
      });
    } finally {
      clearTimeout(minuteur);
    }

    // Jeton expiré : on le renouvelle une fois, puis on rejoue la requête
    if (reponse.status === 401 && jeton && acces && !deuxiemeEssai && (await jeton.rafraichir())) {
      return requete<T>(methode, chemin, options, true);
    }
    if (options.brut) {
      if (!reponse.ok) throw new ErreurApi(reponse.status, null);
      return { statut: reponse.status, donnees: null as T, reponse };
    }
    const texte = await reponse.text();
    const donnees = texte ? JSON.parse(texte) : null;
    if (!reponse.ok) throw new ErreurApi(reponse.status, donnees);
    return { statut: reponse.status, donnees: donnees as T, reponse };
  }

  return {
    get: <T>(chemin: string, parametres?: Parametres) => requete<T>("GET", chemin, { parametres }),
    post: <T>(chemin: string, corps?: unknown) => requete<T>("POST", chemin, { corps: corps ?? {} }),
    patch: <T>(chemin: string, corps: unknown) => requete<T>("PATCH", chemin, { corps }),
    telecharger: (chemin: string, parametres?: Parametres) => requete<null>("GET", chemin, { parametres, brut: true }),
    envoyer: <T>(methode: "POST" | "PATCH", chemin: string, formulaire: FormData) => requete<T>(methode, chemin, { formulaire }),
    supprimer: (chemin: string) => requete<null>("DELETE", chemin),
  };
}

export const api = creerClient();
FIN_FICHIER

mkdir -p deploiement
cat > deploiement/Dockerfile <<'FIN_FICHIER'
# Image de production de Lelou Slam : une seule image pour le site React ET l'API Django.
# Construite par Render à chaque mise à jour de la branche main (voir render.yaml).
# Test en local, depuis la racine du projet :
#   docker build -f deploiement/Dockerfile -t lelou-slam .

# ── Étape 1 : construire le site React ──
FROM node:22-alpine AS site
WORKDIR /site
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ── Étape 2 : Django + Gunicorn, qui sert aussi le site construit ──
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app

COPY backend/requirements.txt ./
RUN pip install -r requirements.txt

COPY backend/ ./
COPY --from=site /site/dist /app/site
ENV PRODUCTION=true \
    DEBUG=false \
    FRONTEND_DIST=/app/site

# Fichiers statiques de l'admin Django et de Swagger (servis par WhiteNoise)
RUN DJANGO_SECRET_KEY=construction python manage.py collectstatic --noinput
# Versions compressées (gzip) du site React : 3 fois moins de données sur la 3G
RUN python -m whitenoise.compress /app/site

# Pas de droits administrateur pour le serveur web
RUN useradd --create-home --uid 1000 lelou && chown -R lelou /app
USER lelou

EXPOSE 8000
# Au démarrage : mise à jour de la base, compte administrateur, puis serveur web.
# Render fournit le port dans $PORT.
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py creer_admin && exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2 --threads 2 --timeout 120 --access-logfile -"]
FIN_FICHIER

cat > render.yaml <<'FIN_FICHIER'
# Plan de déploiement Render (« Blueprint ») : Render lit ce fichier et crée le service.
# Base de données : Neon (gratuite, sans date d'expiration). Photos et sons : Cloudinary.
# Les secrets ne sont JAMAIS écrits ici : Render les demande à la création (sync: false).
services:
  - type: web
    name: lelou-slam
    runtime: docker
    plan: free
    region: frankfurt
    branch: main
    autoDeploy: true
    dockerfilePath: ./deploiement/Dockerfile
    dockerContext: .
    healthCheckPath: /api/sante/
    envVars:
      - key: DJANGO_SECRET_KEY
        generateValue: true          # Render génère une clé secrète aléatoire
      - key: DATABASE_URL
        sync: false                  # adresse de connexion Neon (postgresql://…)
      - key: CLOUDINARY_URL
        sync: false                  # cloudinary://clé:secret@nom-du-compte
      - key: DJANGO_ADMIN_USERNAME
        sync: false                  # ton identifiant d'administrateur
      - key: DJANGO_ADMIN_PASSWORD
        sync: false                  # 12 caractères minimum
FIN_FICHIER

# .dockerignore à la racine (n'agit que sur l'image de production)
if [ ! -f .dockerignore ]; then
cat > .dockerignore <<'FIN_FICHIER'
# Fichiers exclus de l'image de production (deploiement/Dockerfile)
.git
.env
.env.*
**/node_modules
**/.venv
**/__pycache__
**/*.pyc
frontend/dist
backend/media
backend/staticfiles
backend/db.sqlite3
backend/rapport-couverture
backend/.coverage
install_*.sh
FIN_FICHIER
else
  echo "Note : .dockerignore existe déjà à la racine, je ne le modifie pas."
fi

# Dossiers générés à ne jamais envoyer sur GitHub
touch .gitignore
for ligne in "backend/staticfiles/" "frontend/dist/" ".env"; do
  grep -qxF "$ligne" .gitignore || echo "$ligne" >> .gitignore
done

echo ""
echo "Préparation de la mise en ligne terminée."
echo "1) cd backend && source .venv/bin/activate && pip install -r requirements.txt"
echo "2) python manage.py test apps   (96 tests attendus)"
