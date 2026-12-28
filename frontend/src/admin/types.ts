import type { Annonce, ArticleDetail, EvenementDetail, EvenementResume, Page, TalentDetail, TalentResume } from "../api/types";

export type { Page };

export interface Moi {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  nom_affiche: string;
  role: "admin" | "secretaire" | "redacteur";
  role_libelle: string;
  est_administrateur: boolean;
}

export interface Chiffres {
  visiteurs: number;
  pages_vues: number;
}

export interface TableauDeBord {
  aujourd_hui: Chiffres;
  sept_jours: Chiffres;
  trente_jours: Chiffres;
  evolution_visiteurs_pct: number | null;
  adhesions_a_traiter: number;
  articles_a_relire: number;
  prochains_evenements: number;
  inscriptions_7_jours: number;
}

export interface PointSerie {
  periode: string;
  visiteurs: number;
  pages_vues: number;
}

export interface LigneClassement {
  cle: string;
  libelle: string;
  visiteurs: number;
  pages_vues: number;
}

export type StatutAdhesion = "nouvelle" | "contactee" | "acceptee" | "archivee";
export type TypeAdhesion = "benevole" | "slameur" | "atelier" | "information";

export interface Adhesion {
  id: number;
  type: TypeAdhesion;
  type_libelle: string;
  nom: string;
  telephone: string;
  lien_whatsapp: string;
  age: number | null;
  sous_prefecture: string;
  message: string;
  accepte_contact: boolean;
  statut: StatutAdhesion;
  statut_libelle: string;
  note_interne: string;
  created_at: string;
  updated_at: string;
}

export interface StatsAdhesions {
  total: number;
  a_traiter: number;
  par_type: Record<TypeAdhesion, number>;
  par_statut: Record<StatutAdhesion, number>;
}

export type StatutInscrit = "confirmee" | "attente" | "annulee";

export interface Inscrit {
  id: number;
  nom: string;
  telephone: string;
  lien_whatsapp: string;
  age: number | null;
  sous_prefecture: string;
  role: "spectateur" | "slameur";
  role_libelle: string;
  message: string;
  statut: StatutInscrit;
  statut_libelle: string;
  created_at: string;
}

/* ── Contenus (partie 2) ─────────────────────────────── */


export interface AnnonceAdmin extends Annonce {
  est_publiee: boolean;
  est_active: boolean;
  auteur_nom: string | null;
  created_at: string;
  updated_at: string;
}

export interface EvenementListeAdmin extends EvenementResume {
  est_publie: boolean;
}

export interface EvenementAdmin extends EvenementDetail {
  est_publie: boolean;
}

export interface TalentListeAdmin extends TalentResume {
  est_publie: boolean;
  accord_publication: boolean;
}

export interface TalentAdmin extends TalentDetail {
  nom_complet: string;
  accord_publication: boolean;
  est_publie: boolean;
  ordre: number;
}

export type StatutArticle = "brouillon" | "relecture" | "publie";

export interface ArticleEdition extends ArticleDetail {
  statut: StatutArticle;
  statut_libelle: string;
  updated_at: string;
}
