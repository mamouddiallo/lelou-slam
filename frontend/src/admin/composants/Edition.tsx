import { ArrowLeft, ExternalLink } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useLocation } from "react-router";

import { lireErreurs, type ErreursFormulaire } from "../../lib/erreurs";
import type { ValeurImage } from "./Formulaire";

/**
 * État d'un formulaire de contenu : valeurs, images choisies, « modifié ? », erreurs du serveur.
 * `depart` = les valeurs venues du serveur (ou les valeurs vides pour une création).
 */
export function useEdition<V extends Record<string, unknown>>(depart: V | null) {
  const [valeurs, setValeurs] = useState<V | null>(depart);
  const [reference, setReference] = useState<V | null>(depart);
  const [images, setImages] = useState<Record<string, ValeurImage>>({});
  const [erreurs, setErreurs] = useState<ErreursFormulaire>({ champs: {} });
  // Juste après une création, la page de modification s'ouvre avec « Enregistré »
  const [enregistre, setEnregistre] = useState(Boolean((useLocation().state as { cree?: boolean } | null)?.cree));
  const charge = useRef(depart !== null);

  // Premier chargement depuis le serveur
  useEffect(() => {
    if (!charge.current && depart) {
      charge.current = true;
      setValeurs(depart);
      setReference(depart);
    }
  }, [depart]);

  const changer = useCallback(<K extends keyof V>(cle: K, valeur: V[K]) => {
    setValeurs((v) => (v ? { ...v, [cle]: valeur } : v));
    setErreurs((e) => (e.champs[cle as string] ? { ...e, champs: { ...e.champs, [cle as string]: "" } } : e));
    setEnregistre(false);
  }, []);

  const changerImage = useCallback((cle: string, valeur: ValeurImage) => {
    setImages((i) => ({ ...i, [cle]: valeur }));
    setEnregistre(false);
  }, []);

  const modifie =
    valeurs !== null && (JSON.stringify(valeurs) !== JSON.stringify(reference) || Object.values(images).some((i) => i.fichier || i.retirer));

  /** Après un enregistrement réussi : les nouvelles valeurs deviennent la référence. */
  const valider = useCallback((nouvelles: V) => {
    setValeurs(nouvelles);
    setReference(nouvelles);
    setImages({});
    setErreurs({ champs: {} });
    setEnregistre(true);
  }, []);

  const echec = useCallback((erreur: unknown) => {
    setErreurs(lireErreurs(erreur));
    setEnregistre(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true'], [role='alert']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }, []);

  return { valeurs, changer, images, changerImage, modifie, erreurs, enregistre, valider, echec };
}

/** Empêche de quitter la page en perdant des modifications. */
export function GardeModifications({ actif }: { actif: boolean }) {
  const blocage = useBlocker(({ currentLocation, nextLocation }) => actif && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!actif) return;
    const avantFermeture = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avantFermeture);
    return () => window.removeEventListener("beforeunload", avantFermeture);
  }, [actif]);

  return (
    <AnimatePresence>
      {blocage.state === "blocked" && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-encre/40 p-4 sm:items-center">
          <m.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="garde-titre"
            className="w-full max-w-sm rounded-3xl bg-creme p-6 shadow-2xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
          >
            <p id="garde-titre" className="font-titre text-xl font-bold">
              Quitter sans enregistrer ?
            </p>
            <p className="mt-2 text-sm text-encre-doux">Tes modifications seront perdues.</p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
              <button type="button" autoFocus onClick={() => blocage.reset()} className="min-h-11 flex-1 rounded-full bg-encre px-5 text-sm font-semibold text-creme">
                Rester sur la page
              </button>
              <button type="button" onClick={() => blocage.proceed()} className="min-h-11 flex-1 rounded-full border border-encre/15 bg-white px-5 text-sm font-semibold">
                Quitter
              </button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** En-tête des pages de modification : retour, titre, lien vers le site. */
export function EnTeteEdition({ retour, libelleRetour, titre, surTitre, lienPublic, actions }: { retour: string; libelleRetour: string; titre: string; surTitre?: ReactNode; lienPublic?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8">
      <Link to={retour} className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-encre-doux hover:text-encre">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {libelleRetour}
      </Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {surTitre && <div className="mb-2 flex flex-wrap gap-1.5">{surTitre}</div>}
          <h1 className="font-titre text-3xl font-bold break-words sm:text-4xl">{titre}</h1>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {lienPublic && (
            <a href={lienPublic} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-encre/15 bg-white px-5 text-sm font-semibold hover:border-encre/40">
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Voir sur le site
            </a>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
}
