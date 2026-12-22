from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User

from .models import Extrait, Talent


class TalentAPITests(APITestCase):
    def setUp(self):
        self.equipe = User.objects.create_user(
            username="redac", password="motdepasse-test-123", role=User.Role.REDACTEUR
        )
        self.publie = Talent.objects.create(
            nom_scene="La Voix du Fouta",
            nom_complet="Aïssatou Barry",
            citation="Mes mots montent comme la brume sur les collines.",
            sous_prefecture="Diountou",
            accord_publication=True,
            est_publie=True,
        )
        self.sans_accord = Talent.objects.create(nom_scene="Talent sans accord", est_publie=True)
        self.brouillon = Talent.objects.create(nom_scene="Fiche en préparation", accord_publication=True)
        self.liste = reverse("talent-list")

    # ── Visibilité ────────────────────────────────────
    def test_public_ne_voit_que_les_talents_publies_avec_accord(self):
        reponse = self.client.get(self.liste)
        self.assertEqual([t["nom_scene"] for t in reponse.data["results"]], ["La Voix du Fouta"])

    def test_nom_complet_jamais_affiche_au_public(self):
        reponse = self.client.get(reverse("talent-detail", args=[self.publie.slug]))
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertNotIn("nom_complet", reponse.data)
        self.assertNotIn("accord_publication", reponse.data)

    def test_equipe_voit_tout_avec_champs_internes(self):
        self.client.force_authenticate(self.equipe)
        self.assertEqual(self.client.get(self.liste).data["count"], 3)
        reponse = self.client.get(reverse("talent-detail", args=[self.publie.slug]))
        self.assertEqual(reponse.data["nom_complet"], "Aïssatou Barry")

    # ── Accord de publication ─────────────────────────
    def test_publication_impossible_sans_accord(self):
        self.client.force_authenticate(self.equipe)
        reponse = self.client.post(self.liste, {"nom_scene": "Pressé", "est_publie": True}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("est_publie", reponse.data)

    def test_creation_avec_accord(self):
        self.client.force_authenticate(self.equipe)
        reponse = self.client.post(
            self.liste,
            {"nom_scene": "MC Lélouma", "accord_publication": True, "est_publie": True},
            format="json",
        )
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reponse.data["slug"], "mc-lelouma")

    def test_anonyme_ne_peut_pas_creer(self):
        reponse = self.client.post(self.liste, {"nom_scene": "Spam"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Extraits ──────────────────────────────────────
    def url_extraits(self):
        return reverse("talent-ajouter-extrait", args=[self.publie.slug])

    def test_extrait_video_youtube_avec_lien_embed(self):
        self.client.force_authenticate(self.equipe)
        reponse = self.client.post(
            self.url_extraits(),
            {"titre": "Live scène ouverte", "type": "video", "lien_video": "https://youtu.be/dQw4w9WgXcQ"},
            format="json",
        )
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reponse.data["video_embed"], "https://www.youtube.com/embed/dQw4w9WgXcQ")

    def test_extrait_texte(self):
        self.client.force_authenticate(self.equipe)
        reponse = self.client.post(
            self.url_extraits(),
            {"titre": "Brume", "type": "texte", "texte": "Mes mots montent comme la brume…"},
            format="json",
        )
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)

    def test_extrait_audio(self):
        self.client.force_authenticate(self.equipe)
        audio = SimpleUploadedFile("slam.mp3", b"ID3" + b"\x00" * 100, content_type="audio/mpeg")
        reponse = self.client.post(
            self.url_extraits(), {"titre": "Enregistrement", "type": "audio", "fichier_audio": audio}, format="multipart"
        )
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertIn("slam", reponse.data["fichier_audio"])

    def test_extrait_audio_mauvais_format_refuse(self):
        self.client.force_authenticate(self.equipe)
        faux = SimpleUploadedFile("virus.exe", b"MZ", content_type="application/octet-stream")
        reponse = self.client.post(
            self.url_extraits(), {"titre": "Faux", "type": "audio", "fichier_audio": faux}, format="multipart"
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_extrait_sans_contenu_refuse(self):
        self.client.force_authenticate(self.equipe)
        reponse = self.client.post(self.url_extraits(), {"titre": "Vide", "type": "video"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("lien_video", reponse.data)

    def test_fiche_contient_les_extraits_et_suppression(self):
        extrait = Extrait.objects.create(talent=self.publie, titre="Brume", type="texte", texte="…")
        reponse = self.client.get(reverse("talent-detail", args=[self.publie.slug]))
        self.assertEqual([e["titre"] for e in reponse.data["extraits"]], ["Brume"])
        self.client.force_authenticate(self.equipe)
        url = reverse("talent-supprimer-extrait", args=[self.publie.slug, extrait.pk])
        self.assertEqual(self.client.delete(url).status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Extrait.objects.exists())
