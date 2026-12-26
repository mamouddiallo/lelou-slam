import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Parametres } from "../api/client";
import type { ArticleDetail, ArticleResume, EvenementDetail, EvenementResume } from "../api/types";
import { apiAdmin } from "./auth";
import type {
  Adhesion,
  Inscrit,
  LigneClassement,
  Page,
  PointSerie,
  StatsAdhesions,
  StatutInscrit,
  TableauDeBord,
} from "./types";

/* Toutes les clés commencent par "admin" : elles sont effacées à la déconnexion. */

const lire = async <T,>(chemin: string, parametres?: Parametres) => (await apiAdmin.get<T>(chemin, parametres)).donnees;

/* ── Statistiques ─────────────────────────────────────── */

export function useTableauDeBord(actif = true) {
  return useQuery({ queryKey: ["admin", "tableau"], queryFn: () => lire<TableauDeBord>("/stats/tableau-de-bord/"), enabled: actif });
}

export function useVisites(regroupement: "jour" | "mois", jours = 30) {
  return useQuery({
    queryKey: ["admin", "visites", regroupement, jours],
    queryFn: () => lire<PointSerie[]>("/stats/visites/", regroupement === "mois" ? { regroupement } : { jours }),
    placeholderData: keepPreviousData,
  });
}

export function useClassement(type: "pages" | "sources" | "appareils", jours = 30) {
  return useQuery({
    queryKey: ["admin", "classement", type, jours],
    queryFn: () => lire<LigneClassement[]>(`/stats/${type}/`, { jours }),
    placeholderData: keepPreviousData,
  });
}

/* ── Adhésions ────────────────────────────────────────── */

export interface FiltresAdhesions {
  statut?: string;
  type?: string;
  search?: string;
}

export function useAdhesions(filtres: FiltresAdhesions) {
  return useInfiniteQuery({
    queryKey: ["admin", "adhesions", filtres],
    queryFn: ({ pageParam }) =>
      lire<Page<Adhesion>>("/adhesions/", { ...filtres, ordering: "-created_at", taille: 30, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (derniere, pages) => (derniere.next ? pages.length + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

export function useStatsAdhesions() {
  return useQuery({ queryKey: ["admin", "adhesions-stats"], queryFn: () => lire<StatsAdhesions>("/adhesions/stats/") });
}

export function useModifierAdhesion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...champs }: { id: number; statut?: string; note_interne?: string }) =>
      (await apiAdmin.patch<Adhesion>(`/adhesions/${id}/`, champs)).donnees,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["admin", "adhesions"] });
      client.invalidateQueries({ queryKey: ["admin", "adhesions-stats"] });
      client.invalidateQueries({ queryKey: ["admin", "tableau"] });
    },
  });
}

/* ── Événements et inscrits ───────────────────────────── */

export function useEvenementsAdmin(periode: "a_venir" | "passes") {
  return useQuery({
    queryKey: ["admin", "evenements", periode],
    queryFn: () => lire<Page<EvenementResume>>("/evenements/", { periode, taille: 50 }),
    select: (page) => (periode === "a_venir" ? [...page.results].reverse() : page.results),
  });
}

export function useEvenementAdmin(slug: string | undefined) {
  return useQuery({
    queryKey: ["admin", "evenement", slug],
    queryFn: () => lire<EvenementDetail>(`/evenements/${slug}/`),
    enabled: Boolean(slug),
  });
}

export function useInscrits(slug: string | undefined, statut?: StatutInscrit) {
  return useInfiniteQuery({
    queryKey: ["admin", "inscrits", slug, statut ?? "tous"],
    queryFn: ({ pageParam }) =>
      lire<Page<Inscrit>>(`/evenements/${slug}/inscrits/`, { statut, taille: 50, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (derniere, pages) => (derniere.next ? pages.length + 1 : undefined),
    enabled: Boolean(slug),
  });
}

/** Nombre d'inscrits par statut (trois petites requêtes d'un seul élément). */
export function useComptesInscrits(slug: string | undefined) {
  return useQuery({
    queryKey: ["admin", "inscrits", slug, "comptes"],
    queryFn: async () => {
      const statuts: StatutInscrit[] = ["confirmee", "attente", "annulee"];
      const pages = await Promise.all(
        statuts.map((statut) => lire<Page<Inscrit>>(`/evenements/${slug}/inscrits/`, { statut, taille: 1 })),
      );
      return Object.fromEntries(statuts.map((s, i) => [s, pages[i].count])) as Record<StatutInscrit, number>;
    },
    enabled: Boolean(slug),
  });
}

export function useModifierInscrit(slug: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, statut }: { id: number; statut: StatutInscrit }) =>
      (await apiAdmin.patch<Inscrit>(`/inscriptions-evenements/${id}/`, { statut })).donnees,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["admin", "inscrits", slug] });
      client.invalidateQueries({ queryKey: ["admin", "evenements"] });
      client.invalidateQueries({ queryKey: ["admin", "evenement", slug] });
      client.invalidateQueries({ queryKey: ["evenements"] }); // places restantes sur le site public
    },
  });
}

/* ── Articles ─────────────────────────────────────────── */

export interface ArticleAdmin extends ArticleResume {
  statut: "brouillon" | "relecture" | "publie";
}

export function useArticlesARelire() {
  return useQuery({
    queryKey: ["admin", "articles", "a-relire"],
    queryFn: () => lire<Page<ArticleAdmin>>("/articles/a-relire/", { taille: 50 }),
  });
}

export function useArticlesPublies() {
  return useQuery({
    queryKey: ["admin", "articles", "publies"],
    queryFn: () => lire<Page<ArticleAdmin>>("/articles/", { statut: "publie", ordering: "-date_publication", taille: 20 }),
  });
}

export function useArticleAdmin(slug: string | undefined) {
  return useQuery({
    queryKey: ["admin", "article", slug],
    queryFn: () => lire<ArticleDetail & { statut: ArticleAdmin["statut"] }>(`/articles/${slug}/`),
    enabled: Boolean(slug),
  });
}

export function useDeciderArticle() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ slug, decision }: { slug: string; decision: "publier" | "depublier" }) =>
      (await apiAdmin.post<ArticleAdmin>(`/articles/${slug}/${decision}/`)).donnees,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["admin", "articles"] });
      client.invalidateQueries({ queryKey: ["admin", "article"] });
      client.invalidateQueries({ queryKey: ["admin", "tableau"] });
      client.invalidateQueries({ queryKey: ["articles"] }); // listes du site public
    },
  });
}

/* ── Téléchargement d'un export (CSV lisible par Excel) ── */

export async function telechargerExport(chemin: string, parametres: Parametres, nomParDefaut: string) {
  const { reponse } = await apiAdmin.telecharger(chemin, parametres);
  const entete = reponse.headers.get("Content-Disposition") ?? "";
  const nom = /filename="?([^"]+)"?/.exec(entete)?.[1] ?? nomParDefaut;
  const url = URL.createObjectURL(await reponse.blob());
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
