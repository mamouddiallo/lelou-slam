import { ArrowRight, BellOff, CalendarClock, Pin } from "lucide-react";

import { useListeAnnonces } from "../../api/hooks";
import type { AnnonceListe } from "../../api/types";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonVoirPlus, Compte, EnTetePage, EtatErreur, EtatVide } from "../../components/commun/Listes";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { useTitrePage } from "../../hooks/useTitrePage";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";

function CarteAnnonce({ annonce }: { annonce: AnnonceListe }) {
  const image = urlMedia(annonce.image);
  return (
    <article
      className={`overflow-hidden rounded-3xl ring-1 md:grid md:grid-cols-12 ${
        annonce.est_epinglee ? "bg-encre text-creme ring-encre" : "bg-white ring-encre/8"
      }`}
    >
      {image && (
        <div className="aspect-[16/9] md:col-span-4 md:aspect-auto">
          <img src={image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </div>
      )}
      <div className={`p-6 md:p-8 ${image ? "md:col-span-8" : "md:col-span-12"}`}>
        <div className={`flex flex-wrap items-center gap-3 text-sm ${annonce.est_epinglee ? "text-creme/60" : "text-encre-doux"}`}>
          {annonce.est_epinglee && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-projecteur px-3 py-1 text-xs font-bold text-encre">
              <Pin className="h-3 w-3" aria-hidden="true" /> Épinglée
            </span>
          )}
          <span>Publiée le {dateCourte(annonce.date_publication)}</span>
          {annonce.date_expiration && (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> jusqu'au {dateCourte(annonce.date_expiration)}
            </span>
          )}
        </div>
        <h2 className="mt-3 text-2xl font-bold md:text-3xl">{annonce.titre}</h2>
        <p className={`mt-3 text-lg leading-relaxed whitespace-pre-line ${annonce.est_epinglee ? "text-creme/80" : "text-encre-doux"}`}>
          {annonce.contenu}
        </p>
        {annonce.lien && (
          <a
            href={annonce.lien}
            className={`mt-6 inline-flex items-center gap-2 font-semibold ${annonce.est_epinglee ? "text-projecteur" : "text-colline"}`}
            {...(annonce.lien.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            <span className="lien-anime">En savoir plus</span> <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

export default function Annonces() {
  useTitrePage("Annonces");
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useListeAnnonces();
  const annonces = data?.pages.flatMap((p) => p.results) ?? [];
  const total = data?.pages[0]?.count ?? 0;

  return (
    <>
      <EnTetePage
        surtitre="Annonces"
        titre="Ce qu'il faut savoir."
        motsForts={["savoir."]}
        description="Inscriptions, appels à bénévoles, changements de programme : toutes les informations de Lelou Slam."
      />
      <section className="mx-auto max-w-4xl px-5 pb-24 sm:px-8 md:pb-32">
        <Compte enCours={isPending} total={total} singulier="annonce en cours" pluriel="annonces en cours" />
        {isPending ? (
          <div className="space-y-5">
            {[0, 1].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl bg-encre/5" aria-hidden="true" />
            ))}
          </div>
        ) : isError ? (
          <EtatErreur onReessayer={() => refetch()} />
        ) : annonces.length === 0 ? (
          <EtatVide
            icone={BellOff}
            titre="Aucune annonce en ce moment"
            texte="Inscris-toi pour être prévenu des prochaines nouvelles."
            action={<BoutonMagnetique vers="/rejoindre?choix=information">Être tenu informé</BoutonMagnetique>}
          />
        ) : (
          <>
            <ul className="space-y-5">
              {annonces.map((a, i) => (
                <Apparition as="li" key={a.id} delai={Math.min(i, 3) * 0.06}>
                  <CarteAnnonce annonce={a} />
                </Apparition>
              ))}
            </ul>
            <BoutonVoirPlus visible={Boolean(hasNextPage)} enCours={isFetchingNextPage} onClick={() => fetchNextPage()} libelle="Voir plus d'annonces" />
          </>
        )}
      </section>
    </>
  );
}
