import { CircleAlert } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

/**
 * Champs de formulaire accessibles : étiquette liée, aide, message d'erreur annoncé
 * aux lecteurs d'écran (aria-describedby, aria-invalid). Hauteur ≥ 48 px pour le doigt.
 */

const styleChamp =
  "block w-full rounded-2xl border bg-white px-4 py-3 text-base text-encre placeholder:text-encre/35 transition-colors duration-200 focus:outline-none focus:ring-2";

function classesEtat(erreur?: string) {
  return erreur
    ? "border-red-400 focus:border-red-500 focus:ring-red-200"
    : "border-encre/15 hover:border-encre/30 focus:border-colline focus:ring-colline/20";
}

interface Enveloppe {
  etiquette: string;
  aide?: string;
  erreur?: string;
  facultatif?: boolean;
}

function Libelle({ id, etiquette, facultatif }: { id: string; etiquette: string; facultatif?: boolean }) {
  return (
    <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-sm font-semibold">
      {etiquette}
      {facultatif && <span className="text-xs font-normal text-encre-doux">facultatif</span>}
    </label>
  );
}

function Pied({ id, aide, erreur }: { id: string; aide?: string; erreur?: string }) {
  if (erreur)
    return (
      <p id={`${id}-message`} role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-red-700">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {erreur}
      </p>
    );
  if (aide)
    return (
      <p id={`${id}-message`} className="mt-2 text-sm text-encre-doux">
        {aide}
      </p>
    );
  return null;
}

export function ChampTexte({ etiquette, aide, erreur, facultatif, ...props }: Enveloppe & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <Libelle id={id} etiquette={etiquette} facultatif={facultatif} />
      <input
        id={id}
        className={`${styleChamp} min-h-12 ${classesEtat(erreur)}`}
        aria-invalid={Boolean(erreur)}
        aria-describedby={erreur || aide ? `${id}-message` : undefined}
        required={!facultatif}
        {...props}
      />
      <Pied id={id} aide={aide} erreur={erreur} />
    </div>
  );
}

export function ChampZone({ etiquette, aide, erreur, facultatif, ...props }: Enveloppe & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div>
      <Libelle id={id} etiquette={etiquette} facultatif={facultatif} />
      <textarea
        id={id}
        rows={3}
        className={`${styleChamp} resize-y ${classesEtat(erreur)}`}
        aria-invalid={Boolean(erreur)}
        aria-describedby={erreur || aide ? `${id}-message` : undefined}
        required={!facultatif}
        {...props}
      />
      <Pied id={id} aide={aide} erreur={erreur} />
    </div>
  );
}

export function CaseACocher({
  children,
  erreur,
  ...props
}: { children: ReactNode; erreur?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-encre-doux">
        <input
          id={id}
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-colline"
          aria-invalid={Boolean(erreur)}
          aria-describedby={erreur ? `${id}-message` : undefined}
          {...props}
        />
        <span>{children}</span>
      </label>
      <Pied id={id} erreur={erreur} />
    </div>
  );
}

/**
 * Piège à robots : champ invisible pour les humains (et les lecteurs d'écran),
 * mais que les robots remplissent. Le serveur refuse alors l'envoi.
 */
export function PiegeARobots({ valeur, onChange }: { valeur: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Site web
        <input type="text" tabIndex={-1} autoComplete="off" value={valeur} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

/** Bouton d'envoi avec état de chargement. */
export function BoutonEnvoi({ enCours, children }: { enCours: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={enCours}
      className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-projecteur px-6 py-3.5 text-base font-semibold text-encre transition-[background-color,transform] duration-300 hover:bg-projecteur-fonce active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
    >
      {enCours && <span className="h-4 w-4 animate-spin rounded-full border-2 border-encre/30 border-t-encre" aria-hidden="true" />}
      {enCours ? "Envoi en cours…" : children}
    </button>
  );
}

/** Message d'erreur général, en haut du formulaire. */
export function AlerteFormulaire({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      {message}
    </div>
  );
}
