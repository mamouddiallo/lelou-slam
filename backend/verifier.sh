#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────
#  Vérification complète du backend Lelou Slam
#
#  Utilisation (depuis le dossier backend, avec le .venv activé) :
#     ./verifier.sh            contrôles rapides (≈ 1 minute)
#     ./verifier.sh --complet  + fuzzing de toute l'API (≈ 5 à 10 minutes)
#
#  Prérequis : pip install -r requirements-dev.txt
#              le conteneur PostgreSQL démarré (docker compose up -d db)
# ─────────────────────────────────────────────────────────────────────────

cd "$(dirname "$0")" || exit 1
ECHECS=0
etape() { printf "\n\033[1;34m━━ %s ━━\033[0m\n" "$1"; }
ok()    { printf "\033[1;32m✔ %s\033[0m\n" "$1"; }
ko()    { printf "\033[1;31m✘ %s\033[0m\n" "$1"; ECHECS=$((ECHECS + 1)); }

etape "1/6  Migrations oubliées"
if python manage.py makemigrations --check --dry-run >/dev/null 2>&1; then
    ok "Aucune migration oubliée"
else
    ko "Des modèles ont changé sans migration : lance « python manage.py makemigrations »"
fi

etape "2/6  Tests automatiques et couverture"
SORTIE=$(coverage run --source=apps --omit="*/migrations/*,*/tests*.py" manage.py test apps --noinput 2>&1)
echo "$SORTIE" | grep -E "^(Ran|OK|FAILED)|skipped"
if echo "$SORTIE" | grep -qE "^(FAILED|ERROR)"; then
    echo "$SORTIE" | grep -E "^(FAIL|ERROR):" | head -10
    ko "Des tests échouent : relance « python manage.py test apps » pour le détail"
elif coverage report --fail-under=85 >/dev/null 2>&1; then
    ok "Tests OK, couverture : $(coverage report | tail -1 | awk '{print $NF}')"
else
    ko "Couverture inférieure à 85 % : $(coverage report | tail -1 | awk '{print $NF}')"
fi
coverage html -d rapport-couverture >/dev/null 2>&1 && echo "   Détail ligne par ligne : backend/rapport-couverture/index.html"

etape "3/6  Qualité du code (ruff)"
if ruff check apps config --select E,F,B --ignore E501 --exclude "*/migrations/*" --quiet; then
    ok "Aucune erreur détectée"
else
    ko "Ruff a trouvé des problèmes (voir ci-dessus)"
fi

etape "4/6  Failles de sécurité dans le code (bandit)"
# B104 ignoré : « 0.0.0.0 » dans ALLOWED_HOSTS est volontaire (nécessaire pour Docker).
if bandit -r apps config -x "*/tests*.py,*/migrations/*" -s B104 -ll -q; then
    ok "Aucune faille de gravité moyenne ou haute"
else
    ko "Bandit a trouvé des failles (voir ci-dessus)"
fi

etape "5/6  Failles connues dans les dépendances (pip-audit)"
# CVE-2026-137940 (Pillow) ignorée : elle ne touche que ImageMath, que le projet n'utilise pas,
# et aucune version corrigée n'existe encore. À retirer dès qu'une version corrigée sort.
if pip-audit -r requirements.txt --ignore-vuln CVE-2026-137940 --progress-spinner off 2>/dev/null; then
    ok "Aucune faille connue dans les dépendances"
else
    ko "Une dépendance a une faille connue : mets-la à jour dans requirements.txt"
fi

etape "6/6  Fuzzing de l'API (schemathesis)"
if [ "$1" != "--complet" ]; then
    echo "   Ignoré (relance avec ./verifier.sh --complet pour bombarder l'API de requêtes)"
else
    # Base SQLite jetable : le fuzzing crée des milliers d'objets bidons,
    # ta vraie base PostgreSQL n'est jamais touchée.
    export POSTGRES_DB=""
    BASE_JETABLE="db.sqlite3"
    rm -f "$BASE_JETABLE"
    python manage.py migrate -v0
    python manage.py shell -c "
from apps.accounts.models import User
User.objects.create_superuser('fuzz', 'fuzz@exemple.org', 'fuzz-mot-de-passe-123', role='admin')" >/dev/null
    python manage.py runserver 8099 --noreload >/tmp/lelou-fuzz.log 2>&1 &
    SERVEUR=$!
    sleep 4
    JETON=$(curl -s -X POST http://127.0.0.1:8099/api/auth/token/ -H "Content-Type: application/json" \
        -d '{"username":"fuzz","password":"fuzz-mot-de-passe-123"}' | python -c "import sys,json;print(json.load(sys.stdin)['access'])")
    echo "   Passage 1 : visiteur anonyme…"
    schemathesis run http://127.0.0.1:8099/api/schema/ --checks not_a_server_error -n 25 -w 2 --no-color 2>&1 \
        | grep -E "generated|Server error|❌" | tail -3
    echo "   Passage 2 : administrateur connecté…"
    schemathesis run http://127.0.0.1:8099/api/schema/ -H "Authorization: Bearer $JETON" \
        --checks not_a_server_error -n 25 -w 2 --no-color 2>&1 | grep -E "generated|Server error|❌" | tail -3
    kill $SERVEUR 2>/dev/null
    ERREURS_500=$(grep -c '" 500 ' /tmp/lelou-fuzz.log)
    rm -f "$BASE_JETABLE"
    if [ "$ERREURS_500" -eq 0 ]; then
        ok "Aucune erreur serveur (500) pendant le fuzzing"
    else
        ko "$ERREURS_500 erreur(s) 500 : détail dans /tmp/lelou-fuzz.log"
    fi
fi

echo
if [ "$ECHECS" -eq 0 ]; then
    printf "\033[1;32m══ Tout est vert : le backend est prêt ══\033[0m\n"
else
    printf "\033[1;31m══ %s contrôle(s) en échec ══\033[0m\n" "$ECHECS"
    exit 1
fi
