from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User

from .models import Article, Categorie


class ArticleAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username="admin", password="motdepasse-test-123", role=User.Role.ADMIN)
        self.redac = User.objects.create_user(username="redac", password="motdepasse-test-123", role=User.Role.REDACTEUR)
        self.autre = User.objects.create_user(username="autre", password="motdepasse-test-123", role=User.Role.REDACTEUR)
        self.portraits = Categorie.objects.create(nom="Portraits")
        self.textes = Categorie.objects.create(nom="Textes de slam")

        self.publie = Article.objects.create(
            titre="Portrait d'une slameuse de Diountou",
            contenu="mot " * 450,
            categorie=self.portraits,
            statut=Article.Statut.PUBLIE,
            auteur=self.redac,
        )
        self.brouillon = Article.objects.create(titre="Mon brouillon", contenu="…", auteur=self.redac)
        self.brouillon_autre = Article.objects.create(titre="Brouillon d'un autre", contenu="…", auteur=self.autre)
        self.programme = Article.objects.create(
            titre="Article programmé",
            contenu="…",
            statut=Article.Statut.PUBLIE,
            date_publication=timezone.now() + timedelta(days=3),
        )
        self.liste = reverse("article-list")

    def titres(self, reponse):
        return {a["titre"] for a in reponse.data["results"]}

    # ── Visibilité ────────────────────────────────────
    def test_public_ne_voit_que_les_articles_publies(self):
        self.assertEqual(self.titres(self.client.get(self.liste)), {"Portrait d'une slameuse de Diountou"})

    def test_redacteur_voit_publies_et_ses_brouillons(self):
        self.client.force_authenticate(self.redac)
        self.assertEqual(
            self.titres(self.client.get(self.liste)),
            {"Portrait d'une slameuse de Diountou", "Mon brouillon"},
        )

    def test_admin_voit_tout(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(self.liste).data["count"], 4)

    def test_filtre_par_categorie_et_temps_de_lecture(self):
        reponse = self.client.get(self.liste, {"categorie": "portraits"})
        self.assertEqual(reponse.data["count"], 1)
        self.assertEqual(reponse.data["results"][0]["temps_lecture"], 3)  # 450 mots ≈ 3 min
        self.assertEqual(self.client.get(self.liste, {"categorie": "textes-de-slam"}).data["count"], 0)

    # ── Écriture ──────────────────────────────────────
    def test_redacteur_cree_un_brouillon(self):
        self.client.force_authenticate(self.redac)
        reponse = self.client.post(
            self.liste,
            {"titre": "Nouveau texte", "contenu": "Les mots du Fouta…", "categorie_id": self.textes.id},
            format="json",
        )
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reponse.data["statut"], "brouillon")
        self.assertEqual(reponse.data["categorie"]["slug"], "textes-de-slam")

    def test_redacteur_ne_peut_pas_publier_directement(self):
        self.client.force_authenticate(self.redac)
        reponse = self.client.post(self.liste, {"titre": "Pressé", "contenu": "…", "statut": "publie"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("statut", reponse.data)

    def test_redacteur_ne_modifie_pas_l_article_d_un_autre(self):
        self.client.force_authenticate(self.redac)
        url = reverse("article-detail", args=[self.brouillon_autre.slug])
        self.assertEqual(self.client.patch(url, {"titre": "Piraté"}, format="json").status_code, status.HTTP_404_NOT_FOUND)

    def test_redacteur_ne_modifie_plus_un_article_publie(self):
        self.client.force_authenticate(self.redac)
        url = reverse("article-detail", args=[self.publie.slug])
        self.assertEqual(self.client.patch(url, {"titre": "Changé"}, format="json").status_code, status.HTTP_403_FORBIDDEN)

    # ── Circuit de validation ─────────────────────────
    def test_circuit_brouillon_relecture_publication(self):
        self.client.force_authenticate(self.redac)
        reponse = self.client.post(reverse("article-soumettre", args=[self.brouillon.slug]))
        self.assertEqual(reponse.data["statut"], "relecture")
        # Le rédacteur ne peut pas publier lui-même
        self.assertEqual(
            self.client.post(reverse("article-publier", args=[self.brouillon.slug])).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        # L'admin voit l'article dans la file de relecture puis le publie
        self.client.force_authenticate(self.admin)
        a_relire = self.client.get(reverse("article-a-relire"))
        self.assertEqual([a["titre"] for a in a_relire.data["results"]], ["Mon brouillon"])
        reponse = self.client.post(reverse("article-publier", args=[self.brouillon.slug]))
        self.assertEqual(reponse.data["statut"], "publie")
        self.assertIsNotNone(reponse.data["date_publication"])
        # Il est maintenant visible du public
        self.client.force_authenticate(None)
        self.assertIn("Mon brouillon", self.titres(self.client.get(self.liste)))

    # ── Catégories ────────────────────────────────────
    def test_categories_avec_nombre_d_articles(self):
        reponse = self.client.get(reverse("categorie-list"))
        compte = {c["slug"]: c["nombre_articles"] for c in reponse.data}
        self.assertEqual(compte, {"portraits": 1, "textes-de-slam": 0})

    def test_seul_l_admin_cree_une_categorie(self):
        self.client.force_authenticate(self.redac)
        self.assertEqual(
            self.client.post(reverse("categorie-list"), {"nom": "Ateliers"}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.client.force_authenticate(self.admin)
        reponse = self.client.post(reverse("categorie-list"), {"nom": "Vie de la structure"}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reponse.data["slug"], "vie-de-la-structure")
