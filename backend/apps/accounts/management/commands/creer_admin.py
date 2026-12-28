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
