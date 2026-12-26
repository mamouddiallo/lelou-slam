import { CalendarCheck, FileCheck2, LayoutDashboard, UserPlus, type LucideIcon } from "lucide-react";

export interface LienAdmin {
  vers: string;
  libelle: string;
  court: string; // libellé de la barre du bas sur téléphone
  icone: LucideIcon;
  adminSeulement?: boolean;
  badge?: "adhesions_a_traiter" | "articles_a_relire";
}

export const liensAdmin: LienAdmin[] = [
  { vers: "/admin", libelle: "Tableau de bord", court: "Accueil", icone: LayoutDashboard },
  { vers: "/admin/adhesions", libelle: "Adhésions", court: "Adhésions", icone: UserPlus, badge: "adhesions_a_traiter" },
  { vers: "/admin/inscrits", libelle: "Inscrits aux événements", court: "Inscrits", icone: CalendarCheck },
  { vers: "/admin/articles", libelle: "Relecture des articles", court: "Articles", icone: FileCheck2, adminSeulement: true, badge: "articles_a_relire" },
];
