"""Réglages de production : admin créé sans terminal, santé, stockage Cloudinary, site React."""

import io
import os
import tempfile
from pathlib import Path
from unittest import mock

from django.core.files.base import ContentFile
from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import clear_url_caches

from apps.accounts.models import User
from config import stockage


class CreerAdminTests(TestCase):
    def lancer(self, **variables):
        sortie = io.StringIO()
        with mock.patch.dict(os.environ, variables, clear=False):
            call_command("creer_admin", stdout=sortie)
        return sortie.getvalue()

    def test_sans_variables_ne_fait_rien(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            call_command("creer_admin", stdout=io.StringIO())
        self.assertFalse(User.objects.exists())

    def test_cree_puis_met_a_jour(self):
        self.lancer(DJANGO_ADMIN_USERNAME="mamadou", DJANGO_ADMIN_PASSWORD="Lelou-Slam-2027!")
        admin = User.objects.get(username="mamadou")
        self.assertTrue(admin.is_superuser and admin.is_staff)
        self.assertEqual(admin.role, User.Role.ADMIN)
        self.assertTrue(admin.check_password("Lelou-Slam-2027!"))
        # Relancé à chaque démarrage : pas de doublon, nouveau mot de passe pris en compte
        self.assertIn("à jour", self.lancer(DJANGO_ADMIN_USERNAME="mamadou", DJANGO_ADMIN_PASSWORD="Nouveau-Mot-2027!"))
        self.assertEqual(User.objects.count(), 1)
        self.assertTrue(User.objects.get(username="mamadou").check_password("Nouveau-Mot-2027!"))

    def test_mot_de_passe_trop_court_refuse(self):
        with self.assertRaises(CommandError):
            self.lancer(DJANGO_ADMIN_USERNAME="mamadou", DJANGO_ADMIN_PASSWORD="court")


class SanteTests(SimpleTestCase):
    def test_sante_repond_sans_base(self):
        reponse = self.client.get("/api/sante/")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.json(), {"statut": "ok"})


class StockageCloudinaryTests(SimpleTestCase):
    def setUp(self):
        stockage.configurer("cloudinary://cle:secret@lelou")
        self.s = stockage.StockageCloudinary()

    def test_type_selon_extension(self):
        self.assertEqual(stockage.type_cloudinary("a/photo.JPG"), "image")
        self.assertEqual(stockage.type_cloudinary("talents/audio/son.mp3"), "video")
        self.assertEqual(stockage.type_cloudinary("doc.pdf"), "raw")

    @mock.patch("config.stockage.cloudinary.uploader.upload")
    def test_photo_envoyee_avec_nom_unique(self, envoi):
        nom = self.s.save("annonces/2026/photo.jpg", ContentFile(b"x", name="photo.jpg"))
        self.assertRegex(nom, r"^image/lelou-slam/annonces/2026/photo_[0-9a-f]{6}\.jpg$")
        identifiant = envoi.call_args.kwargs["public_id"]
        self.assertEqual(envoi.call_args.kwargs["resource_type"], "image")
        self.assertEqual(f"image/{identifiant}.jpg", nom)
        self.assertEqual(self.s.url(nom), f"https://res.cloudinary.com/lelou/image/upload/v1/{identifiant}.jpg")

    @mock.patch("config.stockage.cloudinary.uploader.upload")
    def test_son_range_avec_les_videos(self, envoi):
        nom = self.s.save("talents/audio/brume.mp3", ContentFile(b"x", name="brume.mp3"))
        self.assertTrue(nom.startswith("video/lelou-slam/talents/audio/brume_"))
        self.assertEqual(envoi.call_args.kwargs["resource_type"], "video")
        self.assertIn("/video/upload/", self.s.url(nom))
        self.assertTrue(self.s.url(nom).endswith(".mp3"))

    @mock.patch("config.stockage.cloudinary.uploader.destroy")
    def test_suppression(self, destruction):
        self.s.delete("image/lelou-slam/annonces/photo_abc123.jpg")
        destruction.assert_called_once_with("lelou-slam/annonces/photo_abc123", resource_type="image", invalidate=True)

    def test_nom_vide(self):
        self.assertEqual(self.s.url(""), "")


class SiteReactTests(SimpleTestCase):
    """En production, Django renvoie index.html pour les pages du site React."""

    def setUp(self):
        self.dossier = Path(tempfile.mkdtemp())
        (self.dossier / "index.html").write_text("<!doctype html><title>Lelou Slam</title>", encoding="utf-8")

    def page(self, adresse):
        import importlib

        import config.urls

        with override_settings(FRONTEND_DIST=self.dossier):
            clear_url_caches()
            importlib.reload(config.urls)
            try:
                return self.client.get(adresse)
            finally:
                pass

    def tearDown(self):
        import importlib

        import config.urls

        clear_url_caches()
        importlib.reload(config.urls)

    def test_pages_react(self):
        for adresse in ["/evenements/scene-ouverte", "/admin/adhesions", "/talents"]:
            with self.subTest(adresse=adresse):
                reponse = self.page(adresse)
                self.assertEqual(reponse.status_code, 200)
                self.assertIn(b"Lelou Slam", b"".join(reponse.streaming_content))

    def test_api_non_interceptee(self):
        self.assertEqual(self.page("/api/sante/").json(), {"statut": "ok"})
        self.assertEqual(self.page("/api/nexiste-pas/").status_code, 404)
