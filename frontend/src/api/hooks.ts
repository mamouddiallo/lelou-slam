import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, ErreurApi } from "./client";
import type {
  Annonce,
  ArticleResume,
  DonneesAdhesion,
  DonneesInscription,
  EvenementDetail,
  EvenementResume,
  Page,
  ReponseInscription,
  TalentResume,
  TypeEvenement,
} from "./types";

/** Annonce affichée dans le bandeau en haut du site (ou null s'il n'y en a pas). */
export function useAnnonceEpinglee() {
  return useQuery({
    queryKey: ["annonce-epinglee"],
    queryFn: async () => {
      const reponse = await api.get<Annonce>("/annonces/epinglee/");
      return reponse.statut === 204 ? null : reponse.donnees;
    },
  });
}

/** Prochains événements, du plus proche au plus lointain. */
export function useEvenementsAVenir(nombre = 3) {
  return useQuery({
    queryKey: ["evenements", "a_venir", nombre],
    queryFn: async () =>
      (await api.get<Page<EvenementResume>>("/evenements/", { periode: "a_venir" })).donnees,
    select: (page) => ({ total: page.count, evenements: page.results.slice(0, nombre) }),
  });
}

/** Talents à afficher sur l'accueil : d'abord ceux mis en avant, sinon les premiers. */
export function useTalentsAccueil(nombre = 4) {
  return useQuery({
    queryKey: ["talents", "accueil"],
    queryFn: async () => (await api.get<Page<TalentResume>>("/talents/")).donnees,
    select: (page) => {
      const enAvant = page.results.filter((t) => t.est_mis_en_avant);
      return {
        total: page.count,
        talents: (enAvant.length ? enAvant : page.results).slice(0, nombre),
      };
    },
  });
}

/** Derniers articles publiés. */
export function useDerniersArticles(nombre = 3) {
  return useQuery({
    queryKey: ["articles", "derniers"],
    queryFn: async () => (await api.get<Page<ArticleResume>>("/articles/")).donnees,
    select: (page) => page.results.slice(0, nombre),
  });
}

// ── Événements ─────────────────────────────────────────────

export type Periode = "a_venir" | "passes";

/** Liste paginée des événements, chargée page par page (« Voir plus »). */
export function useListeEvenements(periode: Periode, type?: TypeEvenement) {
  return useInfiniteQuery({
    queryKey: ["evenements", "liste", periode, type ?? "tous"],
    queryFn: async ({ pageParam }) =>
      (await api.get<Page<EvenementResume>>("/evenements/", { periode, type, page: pageParam })).donnees,
    initialPageParam: 1,
    getNextPageParam: (derniere, pages) => (derniere.next ? pages.length + 1 : undefined),
  });
}

export function useEvenement(slug: string | undefined) {
  return useQuery({
    queryKey: ["evenement", slug],
    queryFn: async () => (await api.get<EvenementDetail>(`/evenements/${slug}/`)).donnees,
    enabled: Boolean(slug),
    retry: (essais, erreur) => !(erreur instanceof ErreurApi && erreur.statut === 404) && essais < 1,
  });
}

export function useInscriptionEvenement(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (donnees: DonneesInscription) =>
      (await api.post<ReponseInscription>(`/evenements/${slug}/inscription/`, donnees)).donnees,
    onSuccess: () => {
      // Les places restantes ont changé : on recharge l'événement et les listes
      client.invalidateQueries({ queryKey: ["evenement", slug] });
      client.invalidateQueries({ queryKey: ["evenements"] });
    },
  });
}

// ── Adhésions ──────────────────────────────────────────────

export function useAdhesion() {
  return useMutation({
    mutationFn: async (donnees: DonneesAdhesion) => (await api.post("/adhesions/", donnees)).donnees,
  });
}
