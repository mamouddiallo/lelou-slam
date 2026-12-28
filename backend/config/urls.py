from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts.views import MoiView
from config.views import application_react, sante

urlpatterns = [
    # Santé du serveur (Render, service de réveil)
    path("api/sante/", sante, name="sante"),

    # Admin Django de secours
    path("django-admin/", admin.site.urls),

    # Authentification JWT (espace admin React)
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/auth/moi/", MoiView.as_view(), name="moi"),

    # Documentation de l'API
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),

    # Modules de l'API
    path("api/", include("apps.annonces.urls")),
    path("api/", include("apps.evenements.urls")),
    path("api/", include("apps.inscriptions.urls")),
    path("api/", include("apps.articles.urls")),
    path("api/", include("apps.talents.urls")),
    path("api/", include("apps.analytics.urls")),
]

# Sert les photos uploadées en développement
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Production : toutes les autres adresses affichent le site React (il gère ses pages lui-même)
if settings.FRONTEND_DIST:
    urlpatterns += [re_path(r"^(?!api/|django-admin/|static/|media/).*$", application_react, name="react")]
