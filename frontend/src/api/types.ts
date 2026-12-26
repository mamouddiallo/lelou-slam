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
