import io
from datetime import timedelta

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User

from .models import Evenement, InscriptionEvenement


def image_test(nom="photo.png"):
    tampon = io.BytesIO()
    Image.new("RGB", (10, 10), "orange").save(tampon, "PNG")
    return SimpleUploadedFile(nom, tampon.getvalue(), content_type="image/png")


class EvenementAPITests(APITestCase):
    def setUp(self):
        cache.clear()  # remet à zéro la limite d'inscriptions par heure
        self.equipe = User.objects.create_user(
            username="secretaire", password="motdepasse-test-123", role=User.Role.SECRETAIRE
        )
        maintenant = timezone.now()
        self.a_venir = Evenement.objects.create(
            titre="Scène ouverte de janvier",
            description="Venez slamer",
            lieu="Maison des jeunes",
            date_debut=maintenant + timedelta(days=7),
            places_max=2,
        )
        self.passe = Evenement.objects.create(
            titre="Atelier de décembre",
            type=Evenement.Type.ATELIER,
            description="…",
            lieu="Lycée",
            date_debut=maintenant - timedelta(days=7),
            compte_rendu="Super atelier",
        )
        self.brouillon = Evenement.objects.create(
            titre="Projet secret", description="…", lieu="?", date_debut=maintenant + timedelta(days=30),
            est_publie=False,
        )
        self.url_inscription = reverse("evenement-inscription", args=[self.a_venir.slug])

    def inscrire(self, telephone, **extra):
        donnees = {"nom": "Aïssatou Diallo", "telephone": telephone, "role": "slameur", **extra}
        return self.client.post(self.url_inscription, donnees, format="json")

    # ── Lecture publique ──────────────────────────────
    def test_public_ne_voit_pas_les_brouillons(self):
        reponse = self.client.get(reverse("evenement-list"))
        titres = {e["titre"] for e in reponse.data["results"]}
        self.assertEqual(titres, {"Scène ouverte de janvier", "Atelier de décembre"})

    def test_filtre_periode(self):
        a_venir = self.client.get(reverse("evenement-list"), {"periode": "a_venir"}).data["results"]
        passes = self.client.get(reverse("evenement-list"), {"periode": "passes"}).data["results"]
        self.assertEqual([e["titre"] for e in a_venir], ["Scène ouverte de janvier"])
        self.assertEqual([e["titre"] for e in passes], ["Atelier de décembre"])

    def test_detail_contient_le_retour(self):
        reponse = self.client.get(reverse("evenement-detail", args=[self.passe.slug]))
        self.assertEqual(reponse.data["compte_rendu"], "Super atelier")
        self.assertTrue(reponse.data["est_passe"])
        self.assertFalse(reponse.data["inscription_possible"])

    # ── Inscriptions ──────────────────────────────────
    def test_inscription_normalise_le_telephone(self):
        reponse = self.inscrire("+224 620 00 00 01")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reponse.data["statut"], "confirmee")
        self.assertEqual(InscriptionEvenement.objects.get().telephone, "+224620000001")

    def test_numero_deja_inscrit_refuse(self):
        self.inscrire("620000001")
        reponse = self.inscrire("620 00 00 01")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("telephone", reponse.data)

    def test_liste_attente_quand_complet(self):
        self.inscrire("620000001")
        self.inscrire("620000002")
        reponse = self.inscrire("620000003")
        self.assertEqual(reponse.data["statut"], "attente")
        self.a_venir.refresh_from_db()
        self.assertEqual(self.a_venir.places_restantes, 0)

    def test_inscription_evenement_passe_refusee(self):
        url = reverse("evenement-inscription", args=[self.passe.slug])
        reponse = self.client.post(url, {"nom": "Test", "telephone": "620000009"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_piege_a_robots(self):
        reponse = self.inscrire("620000001", site_web="http://spam.example")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(InscriptionEvenement.objects.count(), 0)

    def test_numero_local_et_international_identiques(self):
        self.inscrire("620 00 00 01")
        reponse = self.inscrire("+224 620 00 00 01")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(InscriptionEvenement.objects.get().telephone, "+224620000001")

    def test_telephone_invalide(self):
        reponse = self.inscrire("abc")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Espace équipe ─────────────────────────────────
    def test_liste_inscrits_reservee_a_l_equipe(self):
        self.inscrire("620000001")
        url = reverse("evenement-inscrits", args=[self.a_venir.slug])
        self.assertEqual(self.client.get(url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.client.force_authenticate(self.equipe)
        reponse = self.client.get(url)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["results"][0]["lien_whatsapp"], "https://wa.me/224620000001")

    def test_export_csv(self):
        self.inscrire("620000001")
        self.client.force_authenticate(self.equipe)
        reponse = self.client.get(reverse("evenement-export-inscrits", args=[self.a_venir.slug]))
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        contenu = reponse.content.decode("utf-8-sig")
        self.assertIn("Aïssatou Diallo;+224620000001", contenu)

    def test_changer_statut_inscription(self):
        self.inscrire("620000001")
        inscription = InscriptionEvenement.objects.get()
        self.client.force_authenticate(self.equipe)
        url = reverse("inscription-evenement-detail", args=[inscription.pk])
        reponse = self.client.patch(url, {"statut": "annulee"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        inscription.refresh_from_db()
        self.assertEqual(inscription.statut, "annulee")

    def test_ajout_et_suppression_photos(self):
        self.client.force_authenticate(self.equipe)
        url = reverse("evenement-ajouter-photos", args=[self.passe.slug])
        reponse = self.client.post(
            url, {"images": [image_test("a.png"), image_test("b.png")], "legende": "Soirée"}, format="multipart"
        )
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.passe.photos.count(), 2)
        photo = self.passe.photos.first()
        url_suppr = reverse("evenement-supprimer-photo", args=[self.passe.slug, photo.pk])
        self.assertEqual(self.client.delete(url_suppr).status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.passe.photos.count(), 1)
