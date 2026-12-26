import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { creerClient, ErreurApi } from "../api/client";
import type { Moi } from "./types";

/**
 * Connexion de l'équipe (JWT).
 * - jeton d'accès : 60 min, renouvelé automatiquement grâce au jeton de rafraîchissement (7 jours)
 * - les jetons sont gardés dans le navigateur ; « Se déconnecter » les efface
 */

const CLE = "lelou-slam-admin";

interface Jetons {
  access: string;
  refresh: string;
}

function lireJetons(): Jetons | null {
  try {
    const brut = localStorage.getItem(CLE);
    return brut ? (JSON.parse(brut) as Jetons) : null;
  } catch {
    return null;
  }
}

function ecrireJetons(jetons: Jetons | null) {
  try {
    if (jetons) localStorage.setItem(CLE, JSON.stringify(jetons));
    else localStorage.removeItem(CLE);
  } catch {
    /* navigation privée : la session durera le temps de l'onglet */
  }
}

let jetonsEnMemoire: Jetons | null = lireJetons();
let rafraichissementEnCours: Promise<boolean> | null = null;
const abonnes = new Set<() => void>();

function changerJetons(jetons: Jetons | null) {
  jetonsEnMemoire = jetons;
  ecrireJetons(jetons);
  abonnes.forEach((f) => f());
}

/** Un seul renouvellement à la fois, même si plusieurs requêtes expirent ensemble. */
function rafraichir(): Promise<boolean> {
  if (!jetonsEnMemoire) return Promise.resolve(false);
  rafraichissementEnCours ??= (async () => {
    try {
      const { donnees } = await creerClient().post<Jetons>("/auth/token/refresh/", { refresh: jetonsEnMemoire?.refresh });
      changerJetons({ access: donnees.access, refresh: donnees.refresh ?? jetonsEnMemoire!.refresh });
      return true;
    } catch {
      changerJetons(null); // session expirée : retour à l'écran de connexion
      return false;
    } finally {
      rafraichissementEnCours = null;
    }
  })();
  return rafraichissementEnCours;
}

/** Client API de l'espace admin : il ajoute le jeton à chaque requête. */
export const apiAdmin = creerClient({ lire: () => jetonsEnMemoire?.access ?? null, rafraichir });

interface ContexteAuth {
  connecte: boolean;
  moi: Moi | null;
  chargement: boolean;
  seConnecter: (identifiant: string, motDePasse: string) => Promise<void>;
  seDeconnecter: () => void;
}

const Contexte = createContext<ContexteAuth | null>(null);

export function FournisseurAuth({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [connecte, setConnecte] = useState(() => jetonsEnMemoire !== null);
  const [moi, setMoi] = useState<Moi | null>(null);
  const [chargement, setChargement] = useState(connecte);

  useEffect(() => {
    const suivre = () => setConnecte(jetonsEnMemoire !== null);
    abonnes.add(suivre);
    return () => void abonnes.delete(suivre);
  }, []);

  useEffect(() => {
    if (!connecte) {
      setMoi(null);
      setChargement(false);
      client.removeQueries({ queryKey: ["admin"] });
      return;
    }
    let actif = true;
    setChargement(true);
    apiAdmin
      .get<Moi>("/auth/moi/")
      .then(({ donnees }) => actif && setMoi(donnees))
      .catch(() => actif && changerJetons(null))
      .finally(() => actif && setChargement(false));
    return () => {
      actif = false;
    };
  }, [connecte, client]);

  const seConnecter = useCallback(async (identifiant: string, motDePasse: string) => {
    const { donnees } = await creerClient().post<Jetons>("/auth/token/", { username: identifiant.trim(), password: motDePasse });
    changerJetons(donnees);
  }, []);

  const seDeconnecter = useCallback(() => changerJetons(null), []);

  const valeur = useMemo(
    () => ({ connecte, moi, chargement, seConnecter, seDeconnecter }),
    [connecte, moi, chargement, seConnecter, seDeconnecter],
  );
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useAuth() {
  const valeur = useContext(Contexte);
  if (!valeur) throw new Error("useAuth doit être utilisé dans <FournisseurAuth>");
  return valeur;
}

export { ErreurApi };
