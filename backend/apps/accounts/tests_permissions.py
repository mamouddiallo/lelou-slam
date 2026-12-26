"""
Matrice des permissions : chaque route sensible est essayée avec chaque rôle.

Si une route devient accessible à un rôle qui ne devrait pas y avoir accès
(ou l'inverse), ce test échoue et indique précisément laquelle.
"""

import io
from datetime import timedelta

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.annonces.models import Annonce
from apps.articles.models import Article, Categorie
from apps.evenements.models import Evenement, InscriptionEvenement
from apps.inscriptions.models import Adhesion
from apps.talents.models import Talent

EQUIPE = {"redacteur", "secretaire", "admin"}
ADMIN = {"admin"}
TOUS = {"anonyme"} | EQUIPE


def image():
    tampon = io.BytesIO()
    Image.new("RGB", (5, 5), "red").save(tampon, "PNG")
    return SimpleUploadedFile("p.png", tampon.getvalue(), content_type="image/png")


class MatricePermissionsTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.utilisateurs = {
            role: User.objects.create_user(username=role, password="motdepasse-test-123", role=role)
            for role in ("redacteur", "secretaire", "admin")
        }
        self.annonce = Annonce.objects.create(titre="Annonce", contenu="…")
        self.evenement = Evenement.objects.create(
            titre="Scène", description="…", lieu="…", date_debut=timezone.now() + timedelta(days=5)
        )
        self.inscription = InscriptionEvenement.objects.create(evenement=self.evenement, nom="A", telephone="620000001")
        self.adhesion = Adhesion.objects.create(type="benevole", nom="B", telephone="620000002", accepte_contact=True)
        self.categorie = Categorie.objects.create(nom="Portraits")
        self.article = Article.objects.create(titre="Article", contenu="…", statut="relecture", auteur=self.utilisateurs["redacteur"])
        self.talent = Talent.objects.create(nom_scene="Talent", accord_publication=True, est_publie=True)

    def routes(self):
        e, a, ar, t = self.evenement.slug, self.annonce.slug, self.article.slug, self.talent.slug
        return [
            # (méthode, adresse, données, format, rôles autorisés)
            ("get", "/api/annonces/", None, "json", TOUS),
            ("post", "/api/annonces/", {"titre": "N", "contenu": "…"}, "json", EQUIPE),
            ("patch", f"/api/annonces/{a}/", {"titre": "M"}, "json", EQUIPE),
            ("post", "/api/evenements/", {"titre": "E", "description": "…", "lieu": "…", "date_debut": "2030-01-01T10:00:00Z"}, "json", EQUIPE),
            ("patch", f"/api/evenements/{e}/", {"lieu": "Ailleurs"}, "json", EQUIPE),
            ("get", f"/api/evenements/{e}/inscrits/", None, "json", EQUIPE),
            ("get", f"/api/evenements/{e}/inscrits/export/", None, "json", EQUIPE),
            ("post", f"/api/evenements/{e}/photos/", {"images": [image()]}, "multipart", EQUIPE),
            ("post", f"/api/evenements/{e}/inscription/", {"nom": "C", "telephone": "620000009"}, "json", TOUS),
            ("patch", f"/api/inscriptions-evenements/{self.inscription.pk}/", {"statut": "annulee"}, "json", EQUIPE),
            ("post", "/api/adhesions/", {"type": "atelier", "nom": "D", "telephone": "620000010", "accepte_contact": True}, "json", TOUS),
            ("get", "/api/adhesions/", None, "json", EQUIPE),
            ("get", "/api/adhesions/export/", None, "json", EQUIPE),
            ("get", "/api/adhesions/stats/", None, "json", EQUIPE),
            ("patch", f"/api/adhesions/{self.adhesion.pk}/", {"statut": "contactee"}, "json", EQUIPE),
            ("post", "/api/categories/", {"nom": "Nouvelle"}, "json", ADMIN),
            ("post", "/api/articles/", {"titre": "Nouvel article", "contenu": "…"}, "json", EQUIPE),
            ("get", "/api/articles/a-relire/", None, "json", ADMIN),
            ("post", f"/api/articles/{ar}/publier/", None, "json", ADMIN),
            ("post", "/api/talents/", {"nom_scene": "Nouveau"}, "json", EQUIPE),
            ("post", f"/api/talents/{t}/extraits/", {"titre": "T", "type": "texte", "texte": "…"}, "json", EQUIPE),
            ("get", "/api/stats/tableau-de-bord/", None, "json", EQUIPE),
            ("get", "/api/stats/visites/", None, "json", EQUIPE),
            ("get", "/api/stats/sources/", None, "json", EQUIPE),
        ]

    def test_matrice(self):
        for role in ("anonyme", "redacteur", "secretaire", "admin"):
            for methode, url, donnees, fmt, autorises in self.routes():
                with self.subTest(role=role, route=f"{methode.upper()} {url}"):
                    cache.clear()
                    self.client.force_authenticate(self.utilisateurs.get(role))
                    reponse = getattr(self.client, methode)(url, donnees, format=fmt)
                    if role in autorises:
                        self.assertNotIn(reponse.status_code, (401, 403), f"{role} devrait avoir accès")
                        self.assertLess(reponse.status_code, 500)
                    else:
                        self.assertIn(reponse.status_code, (401, 403, 404), f"{role} ne devrait PAS avoir accès")
