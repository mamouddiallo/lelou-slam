import { RefreshCw, Search, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Apparition } from "../animations/Apparition";
import { MotParMot } from "../animations/MotParMot";

/** En-tête commun aux pages de liste : surtitre, grand titre animé, description. */
export function EnTetePage({ surtitre, titre, motsForts, description }: { surtitre: string; titre: string; motsForts?: string[]; description: string }) {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-10 pb-10 sm:px-8 md:pt-16">
      <p className="mb-4 text-sm font-semibold tracking-[0.18em] text-colline uppercase">{surtitre}</p>
      <h1 className="max-w-3xl text-5xl leading-[1.05] font-bold md:text-7xl">
        <MotParMot texte={titre} motsForts={motsForts} />
      </h1>
      <p className="mt-6 max-w-xl text-lg text-encre-doux">{description}</p>
    </section>
  );
}

/** Valeur qui ne change qu'après une pause de frappe (évite une requête par lettre tapée). */
export function useValeurDifferee<T>(valeur: T, delai = 350) {
  const [differee, setDifferee] = useState(valeur);
  useEffect(() => {
    const minuteur = setTimeout(() => setDifferee(valeur), delai);
    return () => clearTimeout(minuteur);
  }, [valeur, delai]);
  return differee;
}

export function ChampRecherche({ valeur, onChange, etiquette }: { valeur: string; onChange: (v: string) => void; etiquette: string }) {
  return (
    <div className="relative w-full md:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-encre-doux" aria-hidden="true" />
      <input
        type="search"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder={etiquette}
        aria-label={etiquette}
        className="min-h-11 w-full rounded-full border border-encre/15 bg-white pr-10 pl-11 text-sm transition-colors placeholder:text-encre/40 hover:border-encre/30 focus:border-colline focus:ring-2 focus:ring-colline/20 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {valeur && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-encre-doux hover:text-encre"
          aria-label="Effacer la recherche"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function EtatVide({ icone: Icone, titre, texte, action }: { icone: LucideIcon; titre: string; texte?: string; action?: ReactNode }) {
  return (
    <Apparition className="flex flex-col items-center rounded-3xl border-2 border-dashed border-encre/15 px-6 py-16 text-center">
      <Icone className="h-10 w-10 text-colline" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-4 text-xl font-semibold">{titre}</p>
      {texte && <p className="mt-2 max-w-md text-encre-doux">{texte}</p>}
      {action && <div className="mt-6">{action}</div>}
    </Apparition>
  );
}

export function EtatErreur({ onReessayer }: { onReessayer: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-encre/8" role="alert">
      <p className="text-xl font-semibold">Impossible de charger cette page</p>
      <p className="mt-2 text-encre-doux">Vérifie ta connexion internet.</p>
      <button
        type="button"
        onClick={onReessayer}
        className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border border-encre/20 px-5 font-semibold hover:border-encre/50"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" /> Réessayer
      </button>
    </div>
  );
}

export function BoutonVoirPlus({ visible, enCours, onClick, libelle }: { visible: boolean; enCours: boolean; onClick: () => void; libelle: string }) {
  if (!visible) return null;
  return (
    <div className="mt-12 flex justify-center">
      <button
        type="button"
        onClick={onClick}
        disabled={enCours}
        className="inline-flex min-h-12 items-center gap-2 rounded-full border border-encre/20 px-6 font-semibold transition-colors hover:border-encre/50 disabled:opacity-60"
      >
        {enCours ? "Chargement…" : libelle}
      </button>
    </div>
  );
}

export function Compte({ enCours, total, singulier, pluriel }: { enCours: boolean; total: number; singulier: string; pluriel: string }) {
  return (
    <p className="mt-6 mb-8 text-sm text-encre-doux" aria-live="polite">
      {enCours ? "Chargement…" : `${total} ${total > 1 ? pluriel : singulier}`}
    </p>
  );
}
