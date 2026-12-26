// Types alignés sur les serializers Django (voir Swagger : /api/docs/)

export interface Page<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Annonce {
  id: number;
  titre: string;
  slug: string;
  contenu: string;
  image: string | null;
  lien: string;
  est_epinglee: boolean;
  date_publication: string;
  date_expiration: string | null;
}

export type TypeEvenement = "scene_ouverte" | "atelier" | "competition" | "intervention" | "autre";

export interface EvenementResume {
  id: number;
  titre: string;
  slug: string;
  type: TypeEvenement;
  type_libelle: string;
  lieu: string;
  date_debut: string;
  date_fin: string | null;
  image_couverture: string | null;
  est_passe: boolean;
  inscription_possible: boolean;
  places_restantes: number | null;
  nombre_photos: number;
}

export interface TalentResume {
  id: number;
  nom_scene: string;
  slug: string;
  photo: string | null;
  citation: string;
  sous_prefecture: string;
  est_mis_en_avant: boolean;
  nombre_extraits: number;
}

export interface ArticleResume {
  id: number;
  titre: string;
  slug: string;
  chapo: string;
  image_couverture: string | null;
  categorie: { id: number; nom: string; slug: string } | null;
  auteur_nom: string | null;
  date_publication: string | null;
  est_mis_en_avant: boolean;
  temps_lecture: number;
}

export interface PhotoEvenement {
  id: number;
  image: string;
  legende: string;
  ordre: number;
}

export interface EvenementDetail extends Omit<EvenementResume, "nombre_photos"> {
  description: string;
  inscriptions_ouvertes: boolean;
  places_max: number | null;
  date_limite_inscription: string | null;
  nombre_inscrits: number;
  compte_rendu: string;
  nombre_participants: number | null;
  lien_video: string;
  photos: PhotoEvenement[];
}

export type RoleInscription = "spectateur" | "slameur";

export interface DonneesInscription {
  nom: string;
  telephone: string;
  age?: number | null;
  sous_prefecture?: string;
  role: RoleInscription;
  message?: string;
  site_web?: string; // piège à robots, toujours vide
}

export interface ReponseInscription extends DonneesInscription {
  id: number;
  statut: "confirmee" | "attente" | "annulee";
}

export type TypeAdhesion = "benevole" | "slameur" | "atelier" | "information";

export interface DonneesAdhesion {
  type: TypeAdhesion;
  nom: string;
  telephone: string;
  age?: number | null;
  sous_prefecture?: string;
  message?: string;
  accepte_contact: boolean;
  site_web?: string; // piège à robots, toujours vide
}

export type TypeExtrait = "audio" | "video" | "texte";

export interface Extrait {
  id: number;
  titre: string;
  type: TypeExtrait;
  type_libelle: string;
  fichier_audio: string | null;
  lien_video: string;
  video_embed: string | null;
  texte: string;
  ordre: number;
}

export interface TalentDetail {
  id: number;
  nom_scene: string;
  slug: string;
  photo: string | null;
  sous_prefecture: string;
  citation: string;
  bio: string;
  lien_facebook: string;
  lien_instagram: string;
  lien_youtube: string;
  lien_tiktok: string;
  est_mis_en_avant: boolean;
  extraits: Extrait[];
}

export interface Categorie {
  id: number;
  nom: string;
  slug: string;
  description: string;
  ordre: number;
  nombre_articles: number;
}

export interface ArticleDetail extends ArticleResume {
  contenu: string;
}

export interface AnnonceListe extends Annonce {
  auteur_nom: string | null;
}
