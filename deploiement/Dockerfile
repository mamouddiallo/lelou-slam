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
