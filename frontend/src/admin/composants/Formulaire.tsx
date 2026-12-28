import { Check, ImagePlus, Trash2, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useId, useState, type ReactNode, type SelectHTMLAttributes } from "react";

/*
 * Briques des formulaires de l'admin (annonces, événements, articles, talents).
 * Mêmes règles que le site : étiquette liée, message d'erreur annoncé, zones de 44 px minimum.
 */

const styleChamp =
  "block w-full rounded-2xl border bg-white px-4 py-3 text-base text-encre transition-colors duration-200 focus:outline-none focus:ring-2";
const etat = (erreur?: string) =>
  erreur ? "border-red-400 focus:border-red-500 focus:ring-red-200" : "border-encre/15 hover:border-encre/30 focus:border-colline focus:ring-colline/20";

function Message({ id, aide, erreur }: { id: string; aide?: string; erreur?: string }) {
  if (erreur)
    return (
      <p id={`${id}-message`} role="alert" className="mt-2 text-sm text-red-700">
        {erreur}
      </p>
    );
  return aide ? (
    <p id={`${id}-message`} className="mt-2 text-sm text-encre-doux">
      {aide}
    </p>
  ) : null;
}

/** Liste déroulante. */
export function ChampListe({
  etiquette,
  aide,
  erreur,
  options,
  ...props
}: { etiquette: string; aide?: string; erreur?: string; options: { valeur: string; libelle: string }[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {etiquette}
      </label>
      <select id={id} className={`${styleChamp} min-h-12 ${etat(erreur)}`} aria-invalid={Boolean(erreur)} aria-describedby={erreur || aide ? `${id}-message` : undefined} {...props}>
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
      <Message id={id} aide={aide} erreur={erreur} />
    </div>
  );
}

/*
 * Dates : Conakry est à l'heure GMT toute l'année (pas d'heure d'été).
 * L'heure saisie est donc directement l'heure UTC envoyée au serveur.
 */
export const versSaisie = (iso: string | null | undefined) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");
export const depuisSaisie = (valeur: string) => (valeur ? `${valeur}:00Z` : null);

export function ChampDateHeure({
  etiquette,
  aide,
  erreur,
  valeur,
  onChange,
  facultatif,
}: {
  etiquette: string;
  aide?: string;
  erreur?: string;
  valeur: string | null;
  onChange: (iso: string | null) => void;
  facultatif?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-sm font-semibold">
        {etiquette}
        {facultatif && <span className="text-xs font-normal text-encre-doux">facultatif</span>}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="datetime-local"
          value={versSaisie(valeur)}
          onChange={(e) => onChange(depuisSaisie(e.target.value))}
          className={`${styleChamp} min-h-12 ${etat(erreur)}`}
          aria-invalid={Boolean(erreur)}
          aria-describedby={erreur || aide ? `${id}-message` : undefined}
          required={!facultatif}
        />
        {facultatif && valeur && (
          <button type="button" onClick={() => onChange(null)} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-encre/15 bg-white hover:border-encre/40" aria-label={`Effacer : ${etiquette}`}>
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <Message id={id} aide={aide} erreur={erreur} />
    </div>
  );
}

/** Interrupteur oui / non (publié, épinglé, inscriptions ouvertes…). */
export function Interrupteur({ etiquette, aide, valeur, onChange, erreur, desactive }: { etiquette: string; aide?: string; valeur: boolean; onChange: (v: boolean) => void; erreur?: string; desactive?: boolean }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <span>
          <span id={`${id}-libelle`} className="block text-sm font-semibold">
            {etiquette}
          </span>
          {aide && <span className="mt-0.5 block text-sm text-encre-doux">{aide}</span>}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={valeur}
          aria-labelledby={`${id}-libelle`}
          disabled={desactive}
          onClick={() => onChange(!valeur)}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${valeur ? "bg-colline" : "bg-encre/20"}`}
        >
          <span className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ${valeur ? "translate-x-6" : ""}`} />
        </button>
      </div>
      {erreur && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {erreur}
        </p>
      )}
    </div>
  );
}

/**
 * Photos prises au téléphone : souvent 4 à 8 Mo. On les réduit dans le navigateur
 * (1600 px, JPEG) avant l'envoi : 10 fois moins de données sur la 3G.
 */
export async function compresserImage(fichier: File, cote = 1600): Promise<File> {
  if (!fichier.type.startsWith("image/") || fichier.type === "image/gif" || fichier.type === "image/svg+xml") return fichier;
  try {
    const image = await createImageBitmap(fichier, { imageOrientation: "from-image" });
    const echelle = Math.min(1, cote / Math.max(image.width, image.height));
    if (echelle === 1 && fichier.size < 600_000) return fichier;
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * echelle);
    toile.height = Math.round(image.height * echelle);
    toile.getContext("2d")!.drawImage(image, 0, 0, toile.width, toile.height);
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.82));
    if (!blob || blob.size >= fichier.size) return fichier;
    return new File([blob], fichier.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return fichier; // format non lu par le navigateur : le serveur décidera
  }
}

/** Valeur d'un champ image : on garde l'ancienne, on en choisit une nouvelle, ou on la retire. */
export type ValeurImage = { fichier?: File; retirer?: boolean };

export function ChampImage({
  etiquette,
  aide,
  erreur,
  actuelle,
  valeur,
  onChange,
  format = "aspect-[16/9]",
}: {
  etiquette: string;
  aide?: string;
  erreur?: string;
  actuelle: string | null;
  valeur: ValeurImage;
  onChange: (v: ValeurImage) => void;
  format?: string;
}) {
  const id = useId();
  const [apercu, setApercu] = useState<string | null>(null);
  const [preparation, setPreparation] = useState(false);

  useEffect(() => {
    if (!valeur.fichier) return setApercu(null);
    const url = URL.createObjectURL(valeur.fichier);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [valeur.fichier]);

  const affichee = valeur.retirer ? null : (apercu ?? actuelle);

  return (
    <div>
      <p className="mb-2 flex items-baseline justify-between text-sm font-semibold">
        {etiquette}
        <span className="text-xs font-normal text-encre-doux">facultatif</span>
      </p>
      <div className={`relative overflow-hidden rounded-2xl border-2 border-dashed ${erreur ? "border-red-300" : "border-encre/15"} bg-white ${format}`}>
        {affichee ? (
          <img src={affichee} alt="" className="h-full w-full object-cover" />
        ) : (
          <label htmlFor={id} className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center text-sm text-encre-doux hover:text-encre">
            <ImagePlus className="h-8 w-8 text-colline" aria-hidden="true" />
            {preparation ? "Préparation de l'image…" : "Choisir une image"}
          </label>
        )}
        {affichee && (
          <div className="absolute right-2 bottom-2 flex gap-2">
            <label htmlFor={id} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-4 text-sm font-semibold shadow hover:bg-white">
              <ImagePlus className="h-4 w-4" aria-hidden="true" /> Changer
            </label>
            <button
              type="button"
              onClick={() => onChange({ retirer: Boolean(actuelle) })}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/95 px-4 text-sm font-semibold text-red-800 shadow hover:bg-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Retirer
            </button>
          </div>
        )}
        <input
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={etiquette}
          onChange={async (e) => {
            const fichier = e.target.files?.[0];
            e.target.value = "";
            if (!fichier) return;
            setPreparation(true);
            onChange({ fichier: await compresserImage(fichier) });
            setPreparation(false);
          }}
        />
      </div>
      <Message id={id} aide={aide} erreur={erreur} />
    </div>
  );
}

/** Bloc de formulaire avec un titre (« Informations », « Inscriptions »…). */
export function Bloc({ titre, description, children }: { titre: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-encre/8 sm:p-6">
      <h2 className="font-titre text-lg font-bold">{titre}</h2>
      {description && <p className="mt-1 text-sm text-encre-doux">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** Barre collée en bas de l'écran : Enregistrer, avec l'état (modifié, enregistré). */
export function BarreEnregistrement({ enCours, modifie, enregistre, libelle = "Enregistrer" }: { enCours: boolean; modifie: boolean; enregistre: boolean; libelle?: string }) {
  return (
    <div className="sticky bottom-20 z-20 mt-8 lg:bottom-4">
      <div className="flex items-center justify-between gap-3 rounded-full bg-encre px-3 py-2 pl-5 text-creme shadow-xl">
        <span className="text-sm" aria-live="polite">
          <AnimatePresence mode="wait">
            {enregistre && !modifie ? (
              <m.span key="ok" className="inline-flex items-center gap-1.5 text-projecteur" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Check className="h-4 w-4" aria-hidden="true" /> Enregistré
              </m.span>
            ) : (
              <m.span key="etat" className="text-creme/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {modifie ? "Modifications non enregistrées" : "Aucune modification"}
              </m.span>
            )}
          </AnimatePresence>
        </span>
        <button
          type="submit"
          disabled={enCours || !modifie}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-projecteur px-5 text-sm font-semibold text-encre transition-[background-color,transform] hover:bg-projecteur-fonce active:scale-[0.97] disabled:opacity-50"
        >
          {enCours && <span className="h-4 w-4 animate-spin rounded-full border-2 border-encre/25 border-t-encre" aria-hidden="true" />}
          {enCours ? "Enregistrement…" : libelle}
        </button>
      </div>
    </div>
  );
}

/** Suppression en deux temps (pas de fenêtre de confirmation du navigateur). */
export function BoutonSupprimer({ libelle, onConfirmer, enCours }: { libelle: string; onConfirmer: () => void; enCours?: boolean }) {
  const [confirmer, setConfirmer] = useState(false);
  useEffect(() => {
    if (!confirmer) return;
    const minuteur = setTimeout(() => setConfirmer(false), 5000);
    return () => clearTimeout(minuteur);
  }, [confirmer]);
  return (
    <button
      type="button"
      onClick={() => (confirmer ? onConfirmer() : setConfirmer(true))}
      disabled={enCours}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${confirmer ? "bg-red-700 text-white hover:bg-red-800" : "border border-red-200 bg-white text-red-800 hover:border-red-400"}`}
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
      {enCours ? "Suppression…" : confirmer ? "Confirmer la suppression" : libelle}
    </button>
  );
}

/** Transforme les valeurs du formulaire en envoi multipart (fichiers compris). */
export function versFormData(valeurs: Record<string, unknown>, images: Record<string, ValeurImage> = {}) {
  const donnees = new FormData();
  for (const [cle, valeur] of Object.entries(valeurs)) {
    if (valeur === undefined) continue;
    donnees.append(cle, valeur === null ? "" : typeof valeur === "boolean" ? String(valeur) : String(valeur));
  }
  for (const [cle, image] of Object.entries(images)) {
    if (image.fichier) donnees.append(cle, image.fichier);
    else if (image.retirer) donnees.append(cle, "");
  }
  return donnees;
}
