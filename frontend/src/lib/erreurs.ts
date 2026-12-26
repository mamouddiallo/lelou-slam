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
  const numero = valeur.replace(/[\s.\-()]/g, "");
  if (!numero) return "Indique ton numéro de téléphone.";
  if (!/^\+?\d{8,15}$/.test(numero)) return "Numéro invalide. Exemple : 620 00 00 00 ou +224 620 00 00 00.";
  return undefined;
}

export function verifierAge(valeur: string) {
  if (!valeur) return undefined;
  const age = Number(valeur);
  if (!Number.isInteger(age) || age < 8 || age > 99) return "Âge invalide (entre 8 et 99 ans).";
  return undefined;
}
