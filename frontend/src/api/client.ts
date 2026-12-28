/**
 * Client HTTP minimal basé sur fetch (intégré au navigateur : 0 Ko à télécharger).
 * Les adresses sont relatives (/api/…) : en développement, Vite les renvoie vers Django.
 *
 * - `api`      : site public, toujours anonyme (un admin connecté voit le site comme un visiteur)
 * - `creerClient(jeton)` : utilisé par l'espace admin pour envoyer le jeton de connexion
 */

export class ErreurApi extends Error {
  constructor(
    public statut: number,
    public donnees: unknown,
  ) {
    super(`Erreur API ${statut}`);
  }
}

export type Parametres = Record<string, string | number | boolean | undefined>;

export interface FournisseurJeton {
  /** Jeton d'accès actuel (ou null si personne n'est connecté) */
  lire: () => string | null;
  /** Tente d'obtenir un nouveau jeton quand l'ancien a expiré ; renvoie false si impossible */
  rafraichir: () => Promise<boolean>;
}

interface Options {
  corps?: unknown;
  formulaire?: FormData; // envoi de fichiers (images, audio) : multipart/form-data
  parametres?: Parametres;
  brut?: boolean; // renvoie la Response telle quelle (téléchargement de fichiers)
}

export function creerClient(jeton?: FournisseurJeton) {
  async function requete<T>(methode: string, chemin: string, options: Options = {}, deuxiemeEssai = false): Promise<{ statut: number; donnees: T; reponse: Response }> {
    const url = new URL(`/api${chemin}`, window.location.origin);
    Object.entries(options.parametres ?? {}).forEach(([cle, valeur]) => {
      if (valeur !== undefined && valeur !== "") url.searchParams.set(cle, String(valeur));
    });

    const entetes: Record<string, string> = {};
    if (options.corps !== undefined) entetes["Content-Type"] = "application/json";
    const acces = jeton?.lire();
    if (acces) entetes.Authorization = `Bearer ${acces}`;

    const controleur = new AbortController();
    // 3G, ou serveur gratuit qui se réveille (jusqu'à 1 min) : on attend, mais pas indéfiniment.
    // Plus longtemps pour envoyer des photos ou un son.
    const minuteur = setTimeout(() => controleur.abort(), options.formulaire ? 120000 : 60000);
    let reponse: Response;
    try {
      reponse = await fetch(url, {
        method: methode,
        headers: entetes,
        body: options.formulaire ?? (options.corps !== undefined ? JSON.stringify(options.corps) : undefined),
        signal: controleur.signal,
      });
    } finally {
      clearTimeout(minuteur);
    }

    // Jeton expiré : on le renouvelle une fois, puis on rejoue la requête
    if (reponse.status === 401 && jeton && acces && !deuxiemeEssai && (await jeton.rafraichir())) {
      return requete<T>(methode, chemin, options, true);
    }
    if (options.brut) {
      if (!reponse.ok) throw new ErreurApi(reponse.status, null);
      return { statut: reponse.status, donnees: null as T, reponse };
    }
    const texte = await reponse.text();
    const donnees = texte ? JSON.parse(texte) : null;
    if (!reponse.ok) throw new ErreurApi(reponse.status, donnees);
    return { statut: reponse.status, donnees: donnees as T, reponse };
  }

  return {
    get: <T>(chemin: string, parametres?: Parametres) => requete<T>("GET", chemin, { parametres }),
    post: <T>(chemin: string, corps?: unknown) => requete<T>("POST", chemin, { corps: corps ?? {} }),
    patch: <T>(chemin: string, corps: unknown) => requete<T>("PATCH", chemin, { corps }),
    telecharger: (chemin: string, parametres?: Parametres) => requete<null>("GET", chemin, { parametres, brut: true }),
    envoyer: <T>(methode: "POST" | "PATCH", chemin: string, formulaire: FormData) => requete<T>(methode, chemin, { formulaire }),
    supprimer: (chemin: string) => requete<null>("DELETE", chemin),
  };
}

export const api = creerClient();
