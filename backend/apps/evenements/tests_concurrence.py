"""
Tests de concurrence : plusieurs personnes envoient le formulaire EXACTEMENT au même moment.

Ils ne sont fiables qu'avec PostgreSQL (comme en vrai) : avec SQLite ils sont ignorés.
Lancement : python manage.py test apps.evenements.tests_concurrence
"""

import threading
import unittest
from datetime import timedelta

from django.core.cache import cache
from django.db import connection
from django.test import TransactionTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.inscriptions.models import Adhesion

from .models import Evenement, InscriptionEvenement


def envoyer_en_meme_temps(url, liste_donnees):
    """Envoie toutes les requêtes en parallèle, libérées au même instant ; renvoie les codes HTTP."""
    depart = threading.Barrier(len(liste_donnees))
    codes = [None] * len(liste_donnees)

    def travail(i, donnees):
        try:
            client = APIClient()
            depart.wait()
            codes[i] = client.post(url, donnees, format="json").status_code
        except Exception as exc:  # une exception = un 500 côté visiteur
            codes[i] = f"exception {type(exc).__name__}"
        finally:
            connection.close()

    fils = [threading.Thread(target=travail, args=(i, d)) for i, d in enumerate(liste_donnees)]
    for f in fils:
        f.start()
    for f in fils:
        f.join()
    return codes


@unittest.skipUnless(connection.vendor == "postgresql", "Tests de concurrence : PostgreSQL requis")
class ConcurrenceTests(TransactionTestCase):
    def setUp(self):
        cache.clear()
        self.evenement = Evenement.objects.create(
            titre="Dernière place",
            description="…",
            lieu="Maison des jeunes",
            date_debut=timezone.now() + timedelta(days=3),
            places_max=1,
        )
        self.url = reverse("evenement-inscription", args=[self.evenement.slug])

    def test_une_seule_personne_obtient_la_derniere_place(self):
        donnees = [{"nom": f"Personne {i}", "telephone": f"62000000{i}"} for i in range(8)]
        codes = envoyer_en_meme_temps(self.url, donnees)
        self.assertEqual(codes, [201] * 8, codes)
        confirmees = InscriptionEvenement.objects.filter(statut="confirmee").count()
        self.assertEqual(confirmees, 1, "Plusieurs personnes ont obtenu la même dernière place")
        self.assertEqual(InscriptionEvenement.objects.filter(statut="attente").count(), 7)

    def test_meme_numero_envoye_plusieurs_fois_en_meme_temps(self):
        donnees = [{"nom": "Double clic", "telephone": "620 11 22 33"}] * 6
        codes = envoyer_en_meme_temps(self.url, donnees)
        self.assertNotIn(500, codes, codes)
        self.assertFalse(any(isinstance(c, str) for c in codes), codes)
        self.assertEqual(codes.count(201), 1, codes)
        self.assertEqual(codes.count(400), 5, codes)
        self.assertEqual(InscriptionEvenement.objects.count(), 1)

    def test_adhesion_envoyee_plusieurs_fois_en_meme_temps(self):
        donnees = [{"type": "benevole", "nom": "Double clic", "telephone": "621000001", "accepte_contact": True}] * 6
        codes = envoyer_en_meme_temps(reverse("adhesion-list"), donnees)
        self.assertFalse(any(isinstance(c, str) for c in codes), codes)
        self.assertNotIn(500, codes, codes)
        self.assertEqual(codes.count(201), 1, codes)
        self.assertEqual(Adhesion.objects.count(), 1)
