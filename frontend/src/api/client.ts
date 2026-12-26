/**
 * Client HTTP minimal basé sur fetch (intégré au navigateur : 0 Ko à télécharger).
 * Les adresses sont relatives (/api/…) : en développement, Vite les renvoie vers Django.
 */

export class ErreurApi extends Error {
  constructor(
    public statut: number,
    public donnees: unknown,
  ) {
    super(`Erreur API ${statut}`);
  }
}

type Parametres = Record<string, string | number | boolean | undefined>;

async function requete<T>(methode: string, chemin: string, corps?: unknown, parametres?: Parametres) {
  const url = new URL(`/api${chemin}`, window.location.origin);
  Object.entries(parametres ?? {}).forEach(([cle, valeur]) => {
    if (valeur !== undefined) url.searchParams.set(cle, String(valeur));
  });

  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), 15000); // 3G : on attend, mais pas indéfiniment

  try {
    const reponse = await fetch(url, {
      method: methode,
      headers: corps ? { "Content-Type": "application/json" } : undefined,
      body: corps ? JSON.stringify(corps) : undefined,
      signal: controleur.signal,
    });
    const texte = await reponse.text();
    const donnees = texte ? JSON.parse(texte) : null;
    if (!reponse.ok) throw new ErreurApi(reponse.status, donnees);
    return { statut: reponse.status, donnees: donnees as T };
  } finally {
    clearTimeout(minuteur);
  }
}

export const api = {
  get: <T>(chemin: string, parametres?: Parametres) => requete<T>("GET", chemin, undefined, parametres),
  post: <T>(chemin: string, corps?: unknown) => requete<T>("POST", chemin, corps),
};
