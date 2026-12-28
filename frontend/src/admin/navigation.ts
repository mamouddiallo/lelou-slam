import { CalendarCheck, CalendarDays, FileCheck2, LayoutDashboard, LayoutGrid, Megaphone, Mic, PenLine, UserPlus, type LucideIcon } from "lucide-react";

export interface LienAdmin {
  vers: string;
  libelle: string;
  icone: LucideIcon;
  description?: string;
  adminSeulement?: boolean;
  badge?: "adhesions_a_traiter" | "articles_a_relire";
}

/** Menu latéral (ordinateur), en deux parties. */
export const sectionsAdmin: { titre: string; liens: LienAdmin[] }[] = [
  {
    titre: "Suivi",
    liens: [
      { vers: "/admin", libelle: "Tableau de bord", icone: LayoutDashboard },
      { vers: "/admin/adhesions", libelle: "Adhésions", icone: UserPlus, badge: "adhesions_a_traiter" },
      { vers: "/admin/inscrits", libelle: "Inscrits aux événements", icone: CalendarCheck },
      { vers: "/admin/relecture", libelle: "Relecture des articles", icone: FileCheck2, adminSeulement: true, badge: "articles_a_relire" },
    ],
  },
  {
    titre: "Contenus du site",
    liens: [
      { vers: "/admin/annonces", libelle: "Annonces", icone: Megaphone, description: "Bandeau du site et page Annonces" },
      { vers: "/admin/evenements", libelle: "Événements", icone: CalendarDays, description: "Agenda, inscriptions, photos et retours" },
      { vers: "/admin/articles", libelle: "Articles", icone: PenLine, description: "Écrire et envoyer en relecture" },
      { vers: "/admin/talents", libelle: "Talents", icone: Mic, description: "Fiches des slameurs et leurs extraits" },
    ],
  },
];

/** Barre d'onglets en bas (téléphone) : 4 onglets, les contenus sont regroupés. */
export const ongletsMobile: (LienAdmin & { court: string; actifSur?: string[] })[] = [
  { vers: "/admin", libelle: "Tableau de bord", court: "Accueil", icone: LayoutDashboard },
  { vers: "/admin/adhesions", libelle: "Adhésions", court: "Adhésions", icone: UserPlus, badge: "adhesions_a_traiter" },
  { vers: "/admin/inscrits", libelle: "Inscrits aux événements", court: "Inscrits", icone: CalendarCheck },
  {
    vers: "/admin/contenus",
    libelle: "Contenus du site",
    court: "Contenus",
    icone: LayoutGrid,
    badge: "articles_a_relire",
    actifSur: ["/admin/contenus", "/admin/annonces", "/admin/evenements", "/admin/articles", "/admin/talents", "/admin/relecture"],
  },
];
