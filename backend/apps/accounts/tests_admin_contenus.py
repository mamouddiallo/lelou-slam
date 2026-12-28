"""Ce dont l'espace admin React a besoin pour créer et modifier les contenus."""

import io
import shutil
import tempfile
from datetime import timedelta

from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.annonces.models import Annonce
from apps.evenements.models import Evenement
from apps.talents.models import Talent

MEDIA_TEST = tempfile.mkdtemp()


def image_png(nom="photo.png"):
    tampon = io.BytesIO()
    Image.new("RGB", (8, 8), "#2e5a43").save(tampon, "PNG")
    tampon.name = nom
    tampon.seek(0)
    return tampon


@override_settings(MEDIA_ROOT=MEDIA_TEST)
class ContenusAdminTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_TEST, ignore_errors=True)

    def setUp(self):
        self.secretaire = User.objects.create_user(username="sec", password="x-motdepasse-1", role=User.Role.SECRETAIRE)
        demain = timezone.now() + timedelta(days=1)
        Evenement.objects.create(titre="Public", description="d", lieu="l", date_debut=demain)
        Evenement.objects.create(titre="Caché", description="d", lieu="l", date_debut=demain, est_publie=False)
        Talent.objects.create(nom_scene="Visible", accord_publication=True, est_publie=True)
        Talent.objects.create(nom_scene="En attente")

    def test_listes_equipe_montrent_la_publication(self):
        self.client.force_authenticate(self.secretaire)
        evenements = self.client.get("/api/evenements/").data["results"]
        self.assertEqual({e["titre"]: e["est_publie"] for e in evenements}, {"Public": True, "Caché": False})
        talents = self.client.get("/api/talents/").data["results"]
        self.assertEqual({t["nom_scene"]: (t["est_publie"], t["accord_publication"]) for t in talents},
                         {"Visible": (True, True), "En attente": (False, False)})

    def test_listes_publiques_inchangees(self):
        evenements = self.client.get("/api/evenements/").data["results"]
        self.assertEqual([e["titre"] for e in evenements], ["Public"])
        self.assertNotIn("est_publie", evenements[0])
        talents = self.client.get("/api/talents/").data["results"]
        self.assertEqual([t["nom_scene"] for t in talents], ["Visible"])
        self.assertNotIn("accord_publication", talents[0])

    def test_formulaire_multipart_image_puis_suppression(self):
        """Le formulaire React envoie tout en multipart : chaînes vides = valeur effacée."""
        self.client.force_authenticate(self.secretaire)
        reponse = self.client.post(
            "/api/annonces/",
            {"titre": "Casting", "contenu": "Venez", "image": image_png(), "est_epinglee": "true", "date_expiration": ""},
            format="multipart",
        )
        self.assertEqual(reponse.status_code, 201, reponse.data)
        self.assertTrue(reponse.data["image"])
        self.assertTrue(reponse.data["est_epinglee"])
        self.assertIsNone(reponse.data["date_expiration"])
        slug = reponse.data["slug"]
        # Modifier sans renvoyer l'image : elle est gardée
        reponse = self.client.patch(f"/api/annonces/{slug}/", {"titre": "Casting de janvier"}, format="multipart")
        self.assertTrue(reponse.data["image"])
        # Image vide : elle est retirée
        reponse = self.client.patch(f"/api/annonces/{slug}/", {"image": ""}, format="multipart")
        self.assertEqual(reponse.status_code, 200, reponse.data)
        self.assertIsNone(reponse.data["image"])
        self.assertFalse(Annonce.objects.get(slug=slug).image)

    def test_evenement_places_vides_illimitees(self):
        self.client.force_authenticate(self.secretaire)
        reponse = self.client.post(
            "/api/evenements/",
            {"titre": "Atelier", "description": "d", "lieu": "Diountou", "type": "atelier",
             "date_debut": "2027-02-06T15:00:00Z", "date_fin": "", "places_max": "", "est_publie": "false"},
            format="multipart",
        )
        self.assertEqual(reponse.status_code, 201, reponse.data)
        self.assertIsNone(reponse.data["places_max"])
        self.assertFalse(reponse.data["est_publie"])
