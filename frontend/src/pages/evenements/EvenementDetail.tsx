import { ArrowLeft, CalendarDays, Camera, Clock, Lock, MapPin, Users } from "lucide-react";
import { AnimatePresence, m, useInView } from "motion/react";
import { useRef } from "react";
import { Link, useParams } from "react-router";

import { ErreurApi } from "../../api/client";
import { useEvenement } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { FormulaireInscription } from "../../components/evenements/FormulaireInscription";
import { Galerie } from "../../components/evenements/Galerie";
import { VideoEvenement } from "../../components/evenements/VideoEvenement";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { useTitrePage } from "../../hooks/useTitrePage";
import { decouperDate } from "../../lib/dates";
import { urlMedia } from "../../lib/media";
import { EnConstruction } from "../EnConstruction";

export default function EvenementDetail() {
  const { slug } = useParams();
  const { data: evenement, isPending, error } = useEvenement(slug);
  useTitrePage(evenement?.titre);
  const zoneInscription = useRef<HTMLElement>(null);
  const inscriptionVisible = useInView(zoneInscription, { margin: "0px 0px -30% 0px" });

  if (error instanceof ErreurApi && error.statut === 404) {
    return <EnConstruction titre="Événement introuvable" texte="Cet événement n'existe pas ou n'est plus en ligne." introuvable />;
  }
  if (error) {
    return <EnConstruction titre="Connexion impossible" texte="Vérifie ta connexion internet puis recharge la page." introuvable />;
  }
  if (isPending || !evenement) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-5 py-16 sm:px-8" aria-label="Chargement">
        <div className="h-6 w-40 rounded bg-encre/5" />
        <div className="mt-6 h-16 w-3/4 rounded bg-encre/5" />
        <div className="mt-10 h-64 rounded-3xl bg-encre/5" />
      </div>
    );
  }

  const date = decouperDate(evenement.date_debut);
  const fin = evenement.date_fin ? decouperDate(evenement.date_fin) : null;
  const image = urlMedia(evenement.image_couverture);
  const passe = evenement.est_passe;

  return (
    <article>
      {/* En-tête */}
      <header className="mx-auto max-w-7xl px-5 pt-8 sm:px-8 md:pt-12">
        <Link to={passe ? "/evenements?periode=passes" : "/evenements"} className="lien-anime inline-flex items-center gap-2 text-sm font-medium text-encre-doux hover:text-encre">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tous les événements
        </Link>
        <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-colline-clair px-3 py-1 text-xs font-semibold text-colline">{evenement.type_libelle}</span>
            {passe && <span className="rounded-full bg-creme-fonce px-3 py-1 text-xs font-semibold text-encre-doux">Événement passé</span>}
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl leading-[1.05] font-bold md:text-6xl">{evenement.titre}</h1>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-encre-doux">
            <li className="flex items-center gap-2 first-letter:uppercase">
              <CalendarDays className="h-5 w-5 text-colline" aria-hidden="true" />
              <span className="first-letter:uppercase">{date.complete}</span>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-colline" aria-hidden="true" />
              {date.heure}
              {fin && ` – ${fin.heure}`}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-colline" aria-hidden="true" /> {evenement.lieu}
            </li>
          </ul>
        </m.div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-10 pb-24 sm:px-8 md:pb-32 lg:grid-cols-12">
        {/* Contenu */}
        <div className="space-y-14 lg:col-span-7">
          {image && (
            <Apparition className="overflow-hidden rounded-3xl">
              <img src={image} alt="" className="aspect-[16/9] w-full object-cover" />
            </Apparition>
          )}

          <Apparition>
            <h2 className="mb-4 text-2xl font-bold">{passe ? "Le programme" : "Au programme"}</h2>
            <p className="text-lg leading-relaxed whitespace-pre-line text-encre-doux">{evenement.description}</p>
          </Apparition>

          {passe && (evenement.compte_rendu || evenement.nombre_participants) && (
            <Apparition className="rounded-3xl bg-white p-7 ring-1 ring-encre/8 md:p-9">
              <p className="mb-3 text-sm font-semibold tracking-[0.18em] text-colline uppercase">Le retour</p>
              {evenement.nombre_participants && (
                <p className="mb-4 flex items-center gap-2 font-titre text-3xl font-bold">
                  <Users className="h-7 w-7 text-colline" aria-hidden="true" />
                  {evenement.nombre_participants} participants
                </p>
              )}
              {evenement.compte_rendu && <p className="text-lg leading-relaxed whitespace-pre-line text-encre-doux">{evenement.compte_rendu}</p>}
            </Apparition>
          )}

          {evenement.lien_video && (
            <Apparition>
              <h2 className="mb-5 text-2xl font-bold">En vidéo</h2>
              <VideoEvenement lien={evenement.lien_video} titre={evenement.titre} />
            </Apparition>
          )}

          {evenement.photos.length > 0 && (
            <Apparition>
              <h2 className="mb-5 flex items-center gap-2 text-2xl font-bold">
                <Camera className="h-6 w-6 text-colline" aria-hidden="true" /> En images
              </h2>
              <Galerie photos={evenement.photos} titre={evenement.titre} />
            </Apparition>
          )}
        </div>

        {/* Colonne inscription (collante sur ordinateur) */}
        <aside ref={zoneInscription} id="inscription" className="scroll-mt-24 lg:col-span-5">
          <div className="rounded-[2rem] bg-white p-6 ring-1 ring-encre/8 sm:p-8 lg:sticky lg:top-28">
            {evenement.inscription_possible ? (
              <>
                <div className="mb-6 flex items-end justify-between gap-4 border-b border-encre/10 pb-6">
                  <h2 className="text-2xl font-bold">Inscription</h2>
                  {evenement.places_restantes !== null && (
                    <p className="text-right text-sm text-encre-doux">
                      <span className="block font-titre text-2xl font-bold text-encre">{evenement.places_restantes}</span>
                      place{evenement.places_restantes > 1 ? "s" : ""} restante{evenement.places_restantes > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
                <FormulaireInscription evenement={evenement} />
              </>
            ) : (
              <div className="text-center">
                <Lock className="mx-auto h-8 w-8 text-encre-doux" strokeWidth={1.5} aria-hidden="true" />
                <h2 className="mt-4 text-xl font-bold">{passe ? "Cet événement est terminé" : "Les inscriptions sont fermées"}</h2>
                <p className="mt-2 text-encre-doux">
                  {passe ? "Merci à toutes celles et ceux qui étaient là !" : "Reste connecté pour les prochains rendez-vous."}
                </p>
                <div className="mt-6 flex flex-col gap-3">
                  <BoutonMagnetique vers="/evenements" className="w-full">
                    Voir les prochains événements
                  </BoutonMagnetique>
                  <BoutonMagnetique vers="/rejoindre?choix=information" variante="fantome" className="w-full">
                    Être prévenu des prochaines dates
                  </BoutonMagnetique>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile : barre fixe « Réserver ma place » tant que le formulaire n'est pas à l'écran */}
      <AnimatePresence>
        {evenement.inscription_possible && !inscriptionVisible && (
          <m.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-encre/10 bg-creme/90 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden"
          >
            <a href="#inscription" className="flex min-h-12 items-center justify-center rounded-full bg-projecteur font-semibold text-encre">
              {evenement.places_restantes === 0 ? "Rejoindre la liste d'attente" : "Réserver ma place"}
            </a>
          </m.div>
        )}
      </AnimatePresence>
    </article>
  );
}
