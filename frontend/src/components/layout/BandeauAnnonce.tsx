import { ArrowRight, Megaphone, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";

import { useAnnonceEpinglee } from "../../api/hooks";

const CLE = "lelou-bandeau-ferme";

function lireFermeture() {
  try {
    return sessionStorage.getItem(CLE);
  } catch {
    return null;
  }
}

/** Bandeau de l'annonce épinglée, en haut de toutes les pages. Fermable pour la visite. */
export function BandeauAnnonce() {
  const { data: annonce } = useAnnonceEpinglee();
  const [fermee, setFermee] = useState(lireFermeture);

  const visible = annonce && fermee !== annonce.slug;

  const fermer = () => {
    if (!annonce) return;
    setFermee(annonce.slug);
    try {
      sessionStorage.setItem(CLE, annonce.slug);
    } catch {
      /* navigation privée : tant pis, le bandeau reviendra */
    }
  };

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="relative bg-encre text-creme"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-2.5 pr-12 text-sm sm:px-8">
            <Megaphone className="h-4 w-4 shrink-0 text-projecteur" aria-hidden="true" />
            <p className="truncate">
              <span className="font-semibold">{annonce.titre}</span>
              <span className="hidden text-creme/70 sm:inline"> · {annonce.contenu}</span>
            </p>
            {annonce.lien ? (
              <a href={annonce.lien} className="ml-auto hidden shrink-0 items-center gap-1 font-semibold text-projecteur sm:flex">
                En savoir plus <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <Link to="/annonces" className="ml-auto hidden shrink-0 items-center gap-1 font-semibold text-projecteur sm:flex">
                Toutes les annonces <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={fermer}
            className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-creme/70 transition-colors hover:text-creme"
            aria-label="Fermer l'annonce"
          >
            <X className="h-4 w-4" />
          </button>
        </m.div>
      )}
    </AnimatePresence>
  );
}
