import { Archive, BadgeCheck, Check, Clock, PhoneCall, Sparkles, X, type LucideIcon } from "lucide-react";

import type { StatutAdhesion, StatutInscrit } from "../types";
import { Pastille } from "./Ui";

type Ton = "jaune" | "vert" | "vert-plein" | "gris" | "rouge";

export const statutsAdhesion: Record<StatutAdhesion, { libelle: string; pluriel: string; icone: LucideIcon; ton: Ton }> = {
  nouvelle: { libelle: "Nouvelle", pluriel: "Nouvelles", icone: Sparkles, ton: "jaune" },
  contactee: { libelle: "Contactée", pluriel: "Contactées", icone: PhoneCall, ton: "vert" },
  acceptee: { libelle: "Acceptée", pluriel: "Acceptées", icone: BadgeCheck, ton: "vert-plein" },
  archivee: { libelle: "Archivée", pluriel: "Archivées", icone: Archive, ton: "gris" },
};

export const statutsInscrit: Record<StatutInscrit, { libelle: string; pluriel: string; icone: LucideIcon; ton: Ton }> = {
  confirmee: { libelle: "Confirmée", pluriel: "Confirmés", icone: Check, ton: "vert" },
  attente: { libelle: "Liste d'attente", pluriel: "En attente", icone: Clock, ton: "jaune" },
  annulee: { libelle: "Annulée", pluriel: "Annulés", icone: X, ton: "gris" },
};

export function PastilleAdhesion({ statut }: { statut: StatutAdhesion }) {
  const s = statutsAdhesion[statut];
  return <Pastille icone={s.icone} libelle={s.libelle} ton={s.ton} />;
}

export function PastilleInscrit({ statut }: { statut: StatutInscrit }) {
  const s = statutsInscrit[statut];
  return <Pastille icone={s.icone} libelle={s.libelle} ton={s.ton} />;
}

/** Lien WhatsApp avec un premier message déjà écrit (modifiable avant l'envoi). */
export function lienWhatsapp(lien: string, nom: string, contexte: string) {
  const prenom = nom.trim().split(/\s+/)[0] ?? "";
  const texte = `Bonjour ${prenom}, c'est l'équipe de Lelou Slam. ${contexte}`;
  return `${lien}?text=${encodeURIComponent(texte)}`;
}

/** Icône WhatsApp simplifiée (Lucide n'a pas les logos de marques). */
export function IconeWhatsapp({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}
