from django.core.exceptions import ValidationError
from django.test import SimpleTestCase

from .models import MESSAGE_INDICATIF, normaliser_telephone, valider_telephone


class TelephoneTests(SimpleTestCase):
    """Un numéro enregistré doit toujours donner un lien WhatsApp qui fonctionne."""

    def test_numeros_acceptes_et_normalises(self):
        cas = {
            "620 11 22 33": "+224620112233",  # Guinée, format local
            "224620112233": "+224620112233",
            "00224 620 11 22 33": "+224620112233",
            "00225 0758504822": "+2250758504822",  # Côte d'Ivoire, avec 00
            "+225 07 58 50 48 22": "+2250758504822",
            "+33 6 12 34 56 78": "+33612345678",
        }
        for saisie, attendu in cas.items():
            with self.subTest(saisie=saisie):
                valider_telephone(saisie)  # ne lève pas d'erreur
                self.assertEqual(normaliser_telephone(saisie), attendu)

    def test_numero_etranger_sans_indicatif_refuse(self):
        for saisie in ["0758504822", "07 58 50 48 22", "33612345678"]:
            with self.subTest(saisie=saisie), self.assertRaisesMessage(ValidationError, MESSAGE_INDICATIF):
                valider_telephone(saisie)

    def test_numero_invalide(self):
        for saisie in ["abc", "12345", "+12 34", "6201122334455667788"]:
            with self.subTest(saisie=saisie), self.assertRaises(ValidationError):
                valider_telephone(saisie)
