from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User

from .models import Annonce


class AnnonceAPITests(APITestCase):
    def setUp(self):
        self.redacteur = User.objects.create_user(
            username="redac", password="motdepasse-test-123", role=User.Role.REDACTEUR
        )
        maintenant = timezone.now()
        self.visible = Annonce.objects.create(titre="Scène ouverte samedi", contenu="Venez nombreux")
        self.brouillon = Annonce.objects.create(titre="Brouillon", contenu="…", est_publiee=False)
        self.expiree = Annonce.objects.create(
            titre="Ancienne annonce",
            contenu="…",
            date_publication=maintenant - timedelta(days=10),
            date_expiration=maintenant - timedelta(days=1),
        )
        self.liste_url = reverse("annonce-list")

    def test_public_ne_voit_que_les_annonces_visibles(self):
        reponse = self.client.get(self.liste_url)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        titres = [a["titre"] for a in reponse.data["results"]]
        self.assertEqual(titres, ["Scène ouverte samedi"])

    def test_equipe_voit_toutes_les_annonces(self):
        self.client.force_authenticate(self.redacteur)
        reponse = self.client.get(self.liste_url)
        self.assertEqual(reponse.data["count"], 3)

    def test_anonyme_ne_peut_pas_creer(self):
        reponse = self.client.post(self.liste_url, {"titre": "Spam", "contenu": "…"})
        self.assertEqual(reponse.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_equipe_peut_creer_et_devient_auteur(self):
        self.client.force_authenticate(self.redacteur)
        reponse = self.client.post(self.liste_url, {"titre": "Atelier d'écriture", "contenu": "Mercredi 15h"})
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reponse.data["slug"], "atelier-decriture")
        self.assertEqual(Annonce.objects.get(slug="atelier-decriture").auteur, self.redacteur)

    def test_slug_unique(self):
        doublon = Annonce.objects.create(titre="Scène ouverte samedi", contenu="Bis")
        self.assertEqual(doublon.slug, "scene-ouverte-samedi-2")

    def test_date_expiration_avant_publication_refusee(self):
        self.client.force_authenticate(self.redacteur)
        maintenant = timezone.now()
        reponse = self.client.post(
            self.liste_url,
            {
                "titre": "Erreur de dates",
                "contenu": "…",
                "date_publication": maintenant.isoformat(),
                "date_expiration": (maintenant - timedelta(days=1)).isoformat(),
            },
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("date_expiration", reponse.data)

    def test_annonce_epinglee(self):
        url = reverse("annonce-epinglee")
        self.assertEqual(self.client.get(url).status_code, status.HTTP_204_NO_CONTENT)
        self.visible.est_epinglee = True
        self.visible.save()
        reponse = self.client.get(url)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["titre"], "Scène ouverte samedi")
