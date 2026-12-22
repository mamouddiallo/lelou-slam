"""
Configuration Django du projet Lelou Slam.

Les valeurs sensibles (clé secrète, mots de passe, etc.) sont lues depuis
le fichier .env placé à la racine du projet (lelou-slam/.env).
"""

from datetime import timedelta
from pathlib import Path

import environ

# ──────────────────────────────────────────────────────────────
# Chemins et variables d'environnement
# ──────────────────────────────────────────────────────────────

BASE_DIR = Path(__file__).resolve().parent.parent  # .../lelou-slam/backend

env = environ.Env(
    DEBUG=(bool, False),
)

# En local (venv), on lit lelou-slam/.env.
# Dans Docker, les variables sont injectées par docker-compose (env_file).
ENV_FILE = BASE_DIR.parent / ".env"
if ENV_FILE.exists():
    environ.Env.read_env(ENV_FILE)

SECRET_KEY = env("DJANGO_SECRET_KEY", default="dev-insecure-change-me")
DEBUG = env("DEBUG", default=True)
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS", default=["localhost", "127.0.0.1", "0.0.0.0"])


# ──────────────────────────────────────────────────────────────
# Applications
# ──────────────────────────────────────────────────────────────

DJANGO_APPS = [
    "unfold",  # doit être AVANT django.contrib.admin
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]

THIRD_PARTY_APPS = [
    "rest_framework",
    "rest_framework_simplejwt",
    "django_filters",
    "corsheaders",
    "drf_spectacular",
]

LOCAL_APPS = [
    "apps.accounts",
    "apps.annonces",
    "apps.evenements",
    "apps.articles",
    "apps.talents",
    "apps.inscriptions",
    "apps.medias",
    "apps.analytics",
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS


# ──────────────────────────────────────────────────────────────
# Middleware
# ──────────────────────────────────────────────────────────────

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",  # le plus haut possible
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


# ──────────────────────────────────────────────────────────────
# Base de données
# PostgreSQL si POSTGRES_DB est défini (Docker), sinon SQLite (dépannage local).
# ──────────────────────────────────────────────────────────────

if env("POSTGRES_DB", default=None):
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": env("POSTGRES_DB"),
            "USER": env("POSTGRES_USER"),
            "PASSWORD": env("POSTGRES_PASSWORD"),
            "HOST": env("POSTGRES_HOST", default="localhost"),
            "PORT": env("POSTGRES_PORT", default="5432"),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ──────────────────────────────────────────────────────────────
# Utilisateurs et mots de passe
# ──────────────────────────────────────────────────────────────

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# ──────────────────────────────────────────────────────────────
# Langue et fuseau horaire
# ──────────────────────────────────────────────────────────────

LANGUAGE_CODE = "fr-fr"
TIME_ZONE = "Africa/Conakry"
USE_I18N = True
USE_TZ = True


# ──────────────────────────────────────────────────────────────
# Fichiers statiques et médias (photos uploadées)
# ──────────────────────────────────────────────────────────────

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"


# ──────────────────────────────────────────────────────────────
# Django REST Framework
# ──────────────────────────────────────────────────────────────

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
        "rest_framework.authentication.SessionAuthentication",  # pratique dans Swagger / admin
    ],
    # Public : lecture seule. Écriture : utilisateur connecté.
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ],
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 12,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    # Anti-spam sur les formulaires publics (inscriptions)
    "DEFAULT_THROTTLE_RATES": {
        "anon": "100/hour",
        "inscriptions": "10/hour",
        "suivi": "600/hour",  # pages vues envoyées par le front
    },
}


# ──────────────────────────────────────────────────────────────
# JWT (connexion à l'espace admin React)
# ──────────────────────────────────────────────────────────────

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}


# ──────────────────────────────────────────────────────────────
# Swagger / OpenAPI (drf-spectacular)
# ──────────────────────────────────────────────────────────────

SPECTACULAR_SETTINGS = {
    "TITLE": "API Lelou Slam",
    "DESCRIPTION": "API de la structure Lelou Slam (préfecture de Lélouma) : "
    "annonces, événements, inscriptions, articles, talents et statistiques.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,  # nécessaire pour l'upload d'images dans Swagger
    "SWAGGER_UI_SETTINGS": {"persistAuthorization": True},
    # Noms clairs pour les listes de choix (utiles pour le client TypeScript du front)
    "ENUM_NAME_OVERRIDES": {
        "TypeEvenementEnum": "apps.evenements.models.Evenement.Type",
        "TypeAdhesionEnum": "apps.inscriptions.models.Adhesion.Type",
        "StatutInscriptionEnum": "apps.evenements.models.InscriptionEvenement.Statut",
        "StatutAdhesionEnum": "apps.inscriptions.models.Adhesion.Statut",
        "StatutArticleEnum": "apps.articles.models.Article.Statut",
        "RoleUtilisateurEnum": "apps.accounts.models.User.Role",
        "RoleInscriptionEnum": "apps.evenements.models.InscriptionEvenement.Role",
    },
}


# ──────────────────────────────────────────────────────────────
# CORS : autorise le front React à appeler l'API
# ──────────────────────────────────────────────────────────────

CORS_ALLOWED_ORIGINS = env.list(
    "CORS_ALLOWED_ORIGINS",
    default=["http://localhost:5173", "http://127.0.0.1:5173"],
)


# ──────────────────────────────────────────────────────────────
# Admin Django (thème Unfold)
# ──────────────────────────────────────────────────────────────

UNFOLD = {
    "SITE_TITLE": "Lelou Slam",
    "SITE_HEADER": "Lelou Slam · Administration",
    "SITE_SYMBOL": "mic",
}
