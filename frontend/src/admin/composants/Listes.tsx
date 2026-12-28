import { ChevronRight, Plus, type LucideIcon } from "lucide-react";
import { m } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { BoutonVoirPlus, EtatErreur, EtatVide } from "../../components/commun/Listes";
import { urlMedia } from "../../lib/media";
import { EnTeteAdmin, Squelette } from "./Ui";

/** Bouton « + Nouveau … » des pages de contenus. */
export function LienNouveau({ vers, children }: { vers: string; children: ReactNode }) {
  return (
    <Link
      to={vers}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-projecteur px-5 text-sm font-semibold text-encre transition-[background-color,transform] hover:bg-projecteur-fonce active:scale-[0.97]"
    >
      <Plus className="h-4 w-4" aria-hidden="true" /> {children}
    </Link>
  );
}

interface RequeteListe<T> {
  data?: { pages: { count: number; results: T[] }[] };
  isPending: boolean;
  isError: boolean;
  isPlaceholderData: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  refetch: () => unknown;
  fetchNextPage: () => unknown;
}

/** Page « liste » commune aux annonces, événements, articles et talents. */
export function PageListe<T extends { id: number }>({
  titre,
  description,
  action,
  filtres,
  requete,
  singulier,
  pluriel,
  vide,
  rendu,
}: {
  titre: string;
  description: string;
  action: ReactNode;
  filtres?: ReactNode;
  requete: RequeteListe<T>;
  singulier: string;
  pluriel: string;
  vide: { icone: LucideIcon; titre: string; texte?: string };
  rendu: (element: T) => ReactNode;
}) {
  const elements = requete.data?.pages.flatMap((p) => p.results) ?? [];
  const total = requete.data?.pages[0]?.count ?? 0;
  return (
    <>
      <EnTeteAdmin titre={titre} description={description} actions={action} />
      {filtres && <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">{filtres}</div>}
      <p className="mb-3 text-sm text-encre-doux" aria-live="polite">
        {requete.isPending ? "Chargement…" : `${total} ${total > 1 ? pluriel : singulier}`}
      </p>
      {requete.isError ? (
        <EtatErreur onReessayer={() => requete.refetch()} />
      ) : requete.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Squelette key={i} className="h-24" />
          ))}
        </div>
      ) : elements.length === 0 ? (
        <EtatVide icone={vide.icone} titre={vide.titre} texte={vide.texte} />
      ) : (
        <ul className={`space-y-2 transition-opacity ${requete.isPlaceholderData ? "opacity-60" : ""}`}>
          {elements.map((e, i) => (
            <m.li key={e.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i, 10) * 0.03 }}>
              {rendu(e)}
            </m.li>
          ))}
        </ul>
      )}
      <BoutonVoirPlus visible={requete.hasNextPage} enCours={requete.isFetchingNextPage} onClick={() => requete.fetchNextPage()} libelle="Voir plus" />
    </>
  );
}

/** Ligne cliquable : vignette, titre, détails, pastilles. */
export function LigneContenu({
  vers,
  image,
  icone: Icone,
  titre,
  details,
  pastilles,
  ronde = false,
}: {
  vers: string;
  image: string | null;
  icone: LucideIcon;
  titre: string;
  details: ReactNode;
  pastilles?: ReactNode;
  ronde?: boolean;
}) {
  const src = urlMedia(image);
  return (
    <Link to={vers} className="group flex items-center gap-4 rounded-3xl bg-white p-3 pr-4 ring-1 ring-encre/8 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <span className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden bg-colline-clair text-colline sm:h-18 sm:w-20 ${ronde ? "rounded-full sm:w-18" : "rounded-2xl"}`}>
        {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Icone className="h-7 w-7" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-semibold">{titre}</span>
        <span className="mt-0.5 block truncate text-sm text-encre-doux">{details}</span>
        {pastilles && <span className="mt-2 flex flex-wrap gap-1.5">{pastilles}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-encre-doux transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}
