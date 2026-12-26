from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class AuthentificationTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="mamadou", password="motdepasse-test-123", first_name="Mamadou", last_name="Diallo", role=User.Role.ADMIN
        )
        self.redac = User.objects.create_user(username="redac", password="motdepasse-test-123", role=User.Role.REDACTEUR)

    def test_connexion_puis_profil(self):
        jetons = self.client.post(reverse("token_obtain_pair"), {"username": "mamadou", "password": "motdepasse-test-123"}).data
        self.assertIn("access", jetons)
        self.assertIn("refresh", jetons)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {jetons['access']}")
        reponse = self.client.get(reverse("moi"))
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["nom_affiche"], "Mamadou Diallo")
        self.assertEqual(reponse.data["role"], "admin")
        self.assertTrue(reponse.data["est_administrateur"])

    def test_profil_redacteur_sans_nom(self):
        self.client.force_authenticate(self.redac)
        reponse = self.client.get(reverse("moi"))
        self.assertEqual(reponse.data["nom_affiche"], "redac")
        self.assertFalse(reponse.data["est_administrateur"])

    def test_profil_refuse_sans_connexion(self):
        self.assertEqual(self.client.get(reverse("moi")).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_mauvais_mot_de_passe(self):
        reponse = self.client.post(reverse("token_obtain_pair"), {"username": "mamadou", "password": "faux"})
        self.assertEqual(reponse.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_rafraichissement_du_jeton(self):
        jetons = self.client.post(reverse("token_obtain_pair"), {"username": "mamadou", "password": "motdepasse-test-123"}).data
        reponse = self.client.post(reverse("token_refresh"), {"refresh": jetons["refresh"]})
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertIn("access", reponse.data)


class PaginationTests(APITestCase):
    def test_taille_de_page_limitee_a_100(self):
        from apps.annonces.models import Annonce

        for i in range(105):
            Annonce.objects.create(titre=f"Annonce {i}", contenu="Texte")
        self.assertEqual(len(self.client.get("/api/annonces/").data["results"]), 12)
        self.assertEqual(len(self.client.get("/api/annonces/?taille=30").data["results"]), 30)
        self.assertEqual(len(self.client.get("/api/annonces/?taille=500").data["results"]), 100)
