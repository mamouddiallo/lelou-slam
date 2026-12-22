from datetime import timedelta

from django.core.cache import cache
from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User

from .models import PageVue, detecter_source

MOBILE = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"
ORDI = "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:148.0) Gecko/20100101 Firefox/148.0"


class SuiviTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.url = reverse("suivi")

    def envoyer(self, chemin="/", ua=MOBILE, ip="10.0.0.1", **extra):
        return self.client.post(self.url, {"chemin": chemin, **extra}, format="json", HTTP_USER_AGENT=ua, REMOTE_ADDR=ip)

    def test_enregistre_une_page_vue_sans_ip(self):
        reponse = self.envoyer("/evenements?x=1", referent="https://m.facebook.com/")
        self.assertEqual(reponse.status_code, status.HTTP_204_NO_CONTENT)
        vue = PageVue.objects.get()
        self.assertEqual(vue.chemin, "/evenements")
        self.assertEqual(vue.source, "facebook")
        self.assertEqual(vue.appareil, "mobile")
        self.assertNotIn("10.0.0.1", vue.visiteur)
        self.assertEqual(len(vue.visiteur), 32)

    def test_meme_visiteur_meme_jour_meme_empreinte(self):
        self.envoyer("/")
        self.envoyer("/talents")
        self.envoyer("/", ip="10.0.0.2")
        self.assertEqual(PageVue.objects.values("visiteur").distinct().count(), 2)

    def test_robots_ignores(self):
        self.envoyer("/", ua="Googlebot/2.1 (+http://www.google.com/bot.html)")
        self.envoyer("/", ua="")
        self.assertEqual(PageVue.objects.count(), 0)

    def test_utm_source_prioritaire(self):
        self.envoyer("/", referent="https://google.com/", utm_source="WhatsApp")
        self.assertEqual(PageVue.objects.get().source, "whatsapp")

    def test_chemin_invalide(self):
        self.assertEqual(self.envoyer("evenements").status_code, status.HTTP_400_BAD_REQUEST)

    def test_detection_des_sources(self):
        self.assertEqual(detecter_source("", ""), "direct")
        self.assertEqual(detecter_source("https://l.facebook.com/l.php"), "facebook")
        self.assertEqual(detecter_source("https://www.google.com/"), "google")
        self.assertEqual(detecter_source("https://wa.me/224620000000"), "whatsapp")
        self.assertEqual(detecter_source("https://exemple.org/page"), "autre")
        self.assertEqual(detecter_source("http://localhost:5173/talents", hote_site="localhost:8000"), "direct")


class StatistiquesTests(APITestCase):
    def setUp(self):
        self.equipe = User.objects.create_user(username="admin", password="motdepasse-test-123", role=User.Role.ADMIN)
        aujourd_hui = timezone.localdate()
        donnees = [
            ("/", "facebook", "mobile", "v1", aujourd_hui),
            ("/", "facebook", "mobile", "v1", aujourd_hui),
            ("/talents", "direct", "ordinateur", "v2", aujourd_hui),
            ("/", "whatsapp", "mobile", "v3", aujourd_hui - timedelta(days=3)),
            ("/evenements", "google", "mobile", "v4", aujourd_hui - timedelta(days=20)),
        ]
        for chemin, source, appareil, visiteur, jour in donnees:
            PageVue.objects.create(chemin=chemin, source=source, appareil=appareil, visiteur=visiteur, date=jour)
        self.client.force_authenticate(self.equipe)

    def test_reserve_a_l_equipe(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(reverse("stats-tableau-de-bord")).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_tableau_de_bord(self):
        reponse = self.client.get(reverse("stats-tableau-de-bord"))
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["aujourd_hui"], {"visiteurs": 2, "pages_vues": 3})
        self.assertEqual(reponse.data["sept_jours"], {"visiteurs": 3, "pages_vues": 4})
        self.assertEqual(reponse.data["trente_jours"], {"visiteurs": 4, "pages_vues": 5})
        self.assertIsNone(reponse.data["evolution_visiteurs_pct"])  # pas de période précédente
        self.assertEqual(reponse.data["adhesions_a_traiter"], 0)

    def test_courbe_par_jour_avec_jours_vides(self):
        reponse = self.client.get(reverse("stats-visites"), {"jours": 7})
        self.assertEqual(len(reponse.data), 7)
        self.assertEqual(reponse.data[-1]["pages_vues"], 3)
        self.assertEqual(reponse.data[-1]["visiteurs"], 2)
        self.assertEqual(reponse.data[-2]["pages_vues"], 0)

    def test_courbe_par_mois(self):
        reponse = self.client.get(reverse("stats-visites"), {"regroupement": "mois"})
        self.assertEqual(len(reponse.data), 12)
        self.assertEqual(sum(p["pages_vues"] for p in reponse.data), 5)

    def test_sources_et_pages(self):
        sources = self.client.get(reverse("stats-sources")).data
        self.assertEqual(sources[0]["cle"], "facebook")
        self.assertEqual(sources[0]["libelle"], "Facebook")
        self.assertEqual(sources[0]["pages_vues"], 2)
        pages = self.client.get(reverse("stats-pages"), {"jours": 7}).data
        self.assertEqual(pages[0], {"cle": "/", "libelle": "/", "visiteurs": 2, "pages_vues": 3})

    def test_purge_des_anciennes_visites(self):
        PageVue.objects.create(chemin="/", visiteur="vieux", date=timezone.localdate() - timedelta(days=500))
        call_command("purger_visites", "--jours", "400", stdout=open("/dev/null", "w"))
        self.assertFalse(PageVue.objects.filter(visiteur="vieux").exists())
        self.assertEqual(PageVue.objects.count(), 5)
