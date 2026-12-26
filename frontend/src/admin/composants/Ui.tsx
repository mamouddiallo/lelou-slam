import { AnimatePresence, m } from "motion/react";
import { X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, type ComponentType, type ReactNode } from "react";

/** En-tête de chaque page de l'admin. */
export function EnTeteAdmin({ titre, description, actions }: { titre: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-titre text-3xl font-bold sm:text-4xl">{titre}</h1>
        {description && <p className="mt-2 max-w-2xl text-encre-doux">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Carte({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 ring-1 ring-encre/8 sm:p-6 ${className}`}>{children}</section>;
}

/** Groupe de boutons à choix unique (ex. 30 jours / 12 mois). */
export function Segment<T extends string>({
  options,
  valeur,
  onChange,
  etiquette,
}: {
  options: { valeur: T; libelle: string; compte?: number }[];
  valeur: T;
  onChange: (v: T) => void;
  etiquette: string;
}) {
  return (
    <div role="radiogroup" aria-label={etiquette} className="inline-flex max-w-full overflow-x-auto rounded-full bg-creme-fonce/70 p-1">
      {options.map((o) => {
        const actif = o.valeur === valeur;
        return (
          <button
            key={o.valeur}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => onChange(o.valeur)}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
              actif ? "bg-white text-encre shadow-sm" : "text-encre-doux hover:text-encre"
            }`}
          >
            {o.libelle}
            {o.compte !== undefined && (
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${actif ? "bg-colline-clair text-colline" : "bg-encre/8"}`}>{o.compte}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Pastille de statut : toujours une icône + un mot (jamais la couleur seule). */
export function Pastille({ icone: Icone, libelle, ton }: { icone: LucideIcon; libelle: string; ton: "jaune" | "vert" | "vert-plein" | "gris" | "rouge" }) {
  const tons = {
    jaune: "bg-projecteur/25 text-encre",
    vert: "bg-colline-clair text-colline",
    "vert-plein": "bg-colline text-creme",
    gris: "bg-encre/8 text-encre-doux",
    rouge: "bg-red-50 text-red-800",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tons[ton]}`}>
      <Icone className="h-3.5 w-3.5" aria-hidden="true" /> {libelle}
    </span>
  );
}

export function BoutonAction({
  icone: Icone,
  children,
  onClick,
  href,
  principal = false,
  enCours = false,
  disabled = false,
}: {
  icone?: ComponentType<{ className?: string }>;
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  principal?: boolean;
  enCours?: boolean;
  disabled?: boolean;
}) {
  const classes = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[background-color,border-color,transform] duration-200 active:scale-[0.97] disabled:opacity-60 ${
    principal ? "bg-projecteur text-encre hover:bg-projecteur-fonce" : "border border-encre/15 bg-white hover:border-encre/40"
  }`;
  const contenu = (
    <>
      {enCours ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-encre/25 border-t-encre" aria-hidden="true" />
      ) : (
        Icone && <Icone className="h-4 w-4" aria-hidden="true" />
      )}
      {children}
    </>
  );
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {contenu}
      </a>
    );
  return (
    <button type="button" onClick={onClick} disabled={disabled || enCours} className={classes}>
      {contenu}
    </button>
  );
}

/**
 * Panneau latéral (ordinateur) ou feuille montant du bas (téléphone).
 * Échap ou clic sur le fond pour fermer ; le focus revient où il était.
 */
export function Tiroir({ ouvert, onFermer, titre, children }: { ouvert: boolean; onFermer: () => void; titre: string; children: ReactNode }) {
  const id = useId();
  const panneau = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const precedent = document.activeElement as HTMLElement | null;
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", surTouche);
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => panneau.current?.focus());
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.body.style.overflow = "";
      precedent?.focus();
    };
  }, [ouvert, onFermer]);

  return (
    <AnimatePresence>
      {ouvert && (
        <div className="fixed inset-0 z-50">
          <m.div
            className="absolute inset-0 bg-encre/40"
            onClick={onFermer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <m.div
            ref={panneau}
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            tabIndex={-1}
            className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-creme p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl focus:outline-none sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:max-h-none sm:w-[28rem] sm:rounded-none sm:rounded-l-3xl sm:p-7"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 id={id} className="font-titre text-2xl font-bold">
                {titre}
              </h2>
              <button type="button" onClick={onFermer} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-encre/5" aria-label="Fermer">
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Bloc gris qui pulse pendant le chargement. */
export function Squelette({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-2xl bg-encre/6 ${className}`} aria-hidden="true" />;
}

/** Date et heure courtes : « 26 déc. 2026, 11:54 » (heure de Conakry). */
export function dateHeure(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Conakry", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** « il y a 3 h », « il y a 2 j » : on voit tout de suite ce qui attend depuis longtemps. */
export function ilYA(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.round(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  const jours = Math.round(heures / 24);
  return jours < 31 ? `il y a ${jours} j` : dateHeure(iso).split(",")[0];
}
