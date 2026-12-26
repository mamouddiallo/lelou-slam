import { ErreurApi } from "../api/client";

export interface ErreursFormulaire {
  /** Message par champ : { telephone: "Ce numéro est déjà inscrit…" } */
  champs: Record<string, string>;
  /** Message général, affiché en haut du formulaire */
  general?: string;
}

/**
 * Traduit une erreur de l'API Django en messages lisibles pour le formulaire.
 * DRF renvoie { champ: ["message"] } ou { detail: "message" }.
 */
export function lireErreurs(erreur: unknown): ErreursFormulaire {
  if (!(erreur instanceof ErreurApi)) {
    return { champs: {}, general: "Connexion impossible. Vérifie ta connexion internet et réessaie." };
  }
  if (erreur.statut === 429) {
    return { champs: {}, general: "Trop d'envois en peu de temps. Patiente quelques minutes avant de réessayer." };
  }
  if (erreur.statut >= 500) {
    return { champs: {}, general: "Le serveur rencontre un problème. Réessaie dans quelques instants." };
  }

  const champs: Record<string, string> = {};
  let general: string | undefined;
  if (erreur.donnees && typeof erreur.donnees === "object") {
    for (const [cle, valeur] of Object.entries(erreur.donnees as Record<string, unknown>)) {
      const message = Array.isArray(valeur) ? String(valeur[0]) : String(valeur);
      if (cle === "detail" || cle === "non_field_errors" || cle === "site_web") general = message;
      else champs[cle] = message;
    }
  }
  if (!general && Object.keys(champs).length === 0) general = "Une erreur est survenue. Réessaie.";
  return { champs, general };
}

/** Vérifications faites dans le navigateur, avant l'envoi (mêmes règles que le serveur). */
export function verifierTelephone(valeur: string) {
  let numero = valeur.replace(/[\s.\-()]/g, "");
  if (!numero) return "Indique ton numéro de téléphone.";
  if (numero.startsWith("00")) numero = `+${numero.slice(2)}`;
  if (/^\d{9}$/.test(numero) || /^224\d{9}$/.test(numero)) return undefined; // numéro guinéen : +224 ajouté par le serveur
  if (/^\+\d{8,15}$/.test(numero)) return undefined;
  // Sans indicatif, impossible de savoir le pays : le lien WhatsApp ne marcherait pas
  if (/^\d{8,15}$/.test(numero)) return "Ajoute l'indicatif du pays. Exemple : +225 07 58 50 48 22.";
  return "Numéro invalide. Exemple : 620 00 00 00 ou +224 620 00 00 00.";
}

export function verifierAge(valeur: string) {
  if (!valeur) return undefined;
  const age = Number(valeur);
  if (!Number.isInteger(age) || age < 8 || age > 99) return "Âge invalide (entre 8 et 99 ans).";
  return undefined;
}
