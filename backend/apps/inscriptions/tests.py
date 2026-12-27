from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User

from .models import Adhesion


class AdhesionAPITests(APITestCase):
    def setUp(self):
        cache.clear()  # remet à zéro la limite d'envois par heure
        self.equipe = User.objects.create_user(
            username="secretaire", password="motdepasse-test-123", role=User.Role.SECRETAIRE
        )
        self.url = reverse("adhesion-list")

    def envoyer(self, **extra):
        donnees = {
            "type": "benevole",
            "nom": "Kadiatou Sow",
            "telephone": "+224 621 00 00 01",
            "sous_prefecture": "Diountou",
            "accepte_contact": True,
            **extra,
        }
        return self.client.post(self.url, donnees, format="json")

    # ── Formulaire public ─────────────────────────────
    def test_envoi_public(self):
        reponse = self.envoyer()
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        adhesion = Adhesion.objects.get()
        self.assertEqual(adhesion.telephone, "+224621000001")
        self.assertEqual(adhesion.statut, "nouvelle")
        self.assertNotIn("note_interne", reponse.data)

    def test_consentement_obligatoire(self):
        reponse = self.envoyer(accepte_contact=False)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("accepte_contact", reponse.data)

    def test_meme_numero_meme_choix_refuse(self):
        self.envoyer()
        reponse = self.envoyer(telephone="621 00 00 01")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_meme_numero_autre_choix_accepte(self):
        self.envoyer()
        reponse = self.envoyer(type="atelier")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Adhesion.objects.count(), 2)

    def test_piege_a_robots(self):
        reponse = self.envoyer(site_web="http://spam.example")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Adhesion.objects.count(), 0)

    # ── Espace équipe ─────────────────────────────────
    def test_liste_reservee_a_l_equipe(self):
        self.envoyer()
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.client.force_authenticate(self.equipe)
        reponse = self.client.get(self.url)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["results"][0]["lien_whatsapp"], "https://wa.me/224621000001")

    def test_filtre_par_type(self):
        self.envoyer()
        self.envoyer(type="slameur", telephone="621000002")
        self.client.force_authenticate(self.equipe)
        reponse = self.client.get(self.url, {"type": "slameur"})
        self.assertEqual(reponse.data["count"], 1)

    def test_changer_statut_et_note(self):
        self.envoyer()
        adhesion = Adhesion.objects.get()
        self.client.force_authenticate(self.equipe)
        url = reverse("adhesion-detail", args=[adhesion.pk])
        reponse = self.client.patch(url, {"statut": "contactee", "note_interne": "Appelée le 22/12"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        adhesion.refresh_from_db()
        self.assertEqual(adhesion.statut, "contactee")
        self.assertEqual(adhesion.note_interne, "Appelée le 22/12")

    def test_export_csv(self):
        self.envoyer()
        self.client.force_authenticate(self.equipe)
        reponse = self.client.get(reverse("adhesion-export"))
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertIn("Kadiatou Sow;+224621000001;Devenir bénévole", reponse.content.decode("utf-8-sig"))

    def test_stats(self):
        self.envoyer()
        self.envoyer(type="slameur", telephone="621000002")
        self.client.force_authenticate(self.equipe)
        reponse = self.client.get(reverse("adhesion-stats"))
        self.assertEqual(reponse.data["total"], 2)
        self.assertEqual(reponse.data["a_traiter"], 2)
        self.assertEqual(reponse.data["par_type"]["slameur"], 1)
        self.assertEqual(reponse.data["par_type"]["atelier"], 0)


class IndicatifAdhesionTests(APITestCase):
    def test_numero_ivoirien_sans_indicatif_refuse_avec_message(self):
        reponse = self.client.post(
            "/api/adhesions/",
            {"type": "benevole", "nom": "Test Indicatif", "telephone": "0758504822", "accepte_contact": True},
            format="json",
        )
        self.assertEqual(reponse.status_code, 400)
        self.assertIn("indicatif", str(reponse.data["telephone"]))

    def test_numero_ivoirien_avec_00_accepte(self):
        reponse = self.client.post(
            "/api/adhesions/",
            {"type": "benevole", "nom": "Test Indicatif", "telephone": "00225 0758504822", "accepte_contact": True},
            format="json",
        )
        self.assertEqual(reponse.status_code, 201, reponse.data)
        from .models import Adhesion

        adhesion = Adhesion.objects.get(nom="Test Indicatif")
        self.assertEqual(adhesion.telephone, "+2250758504822")
        self.assertEqual(adhesion.lien_whatsapp, "https://wa.me/2250758504822")
