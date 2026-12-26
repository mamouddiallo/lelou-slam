import { useQuery } from "@tanstack/react-query";

import { api } from "./client";
import type { Annonce, ArticleResume, EvenementResume, Page, TalentResume } from "./types";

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
