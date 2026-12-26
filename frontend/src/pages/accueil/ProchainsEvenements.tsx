import { ArrowRight, CalendarX2, MapPin, Users } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import { useEvenementsAVenir } from "../../api/hooks";
import type { EvenementResume } from "../../api/types";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { TitreSection } from "../../components/ui/TitreSection";
import { decouperDate } from "../../lib/dates";

function CarteEvenement({ evenement }: { evenement: EvenementResume }) {
  const date = decouperDate(evenement.date_debut);
  const complet = evenement.places_restantes === 0;

  return (
    <m.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="group relative flex h-full flex-col rounded-3xl bg-white p-6 ring-1 ring-encre/8 md:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-colline text-creme">
          <span className="font-titre text-2xl leading-none font-bold">{date.jour}</span>
          <span className="mt-1 text-[11px] tracking-wider uppercase">{date.mois}</span>
        </div>
        <span className="rounded-full bg-colline-clair px-3 py-1 text-xs font-semibold text-colline">{evenement.type_libelle}</span>
      </div>

      <h3 className="mt-6 text-xl font-bold md:text-2xl">
        <Link to={`/evenements/${evenement.slug}`} className="after:absolute after:inset-0">
          {evenement.titre}
        </Link>
      </h3>

      <ul className="mt-4 space-y-2 text-sm text-encre-doux">
        <li className="first-letter:uppercase">
          {date.complete} · {date.heure}
        </li>
        <li className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> {evenement.lieu}
        </li>
        {evenement.places_restantes !== null && (
          <li className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            {complet ? "Complet, inscription en liste d'attente" : `${evenement.places_restantes} places restantes`}
          </li>
        )}
      </ul>

      <span className="mt-auto flex items-center gap-2 pt-6 font-semibold text-colline">
        {evenement.inscription_possible ? "S'inscrire" : "Voir le détail"}
        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </m.article>
  );
}

function Squelette() {
  return <div className="h-72 animate-pulse rounded-3xl bg-encre/5" aria-hidden="true" />;
}

export function ProchainsEvenements() {
  const { data, isPending, isError } = useEvenementsAVenir(3);
  const evenements = data?.evenements ?? [];

  return (
    <section className="bg-creme-fonce/60">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
        <TitreSection
          surtitre="Agenda"
          titre="Les prochains rendez-vous"
          description="Viens écouter, viens slamer : chaque scène est ouverte à tous."
          action={
            <BoutonMagnetique vers="/evenements" variante="fantome">
              Tout l'agenda
            </BoutonMagnetique>
          }
        />

        {isPending ? (
          <div className="grid gap-5 md:grid-cols-3">
            <Squelette />
            <Squelette />
            <Squelette />
          </div>
        ) : isError || evenements.length === 0 ? (
          <Apparition className="flex flex-col items-center rounded-3xl border-2 border-dashed border-encre/15 px-6 py-16 text-center">
            <CalendarX2 className="h-10 w-10 text-colline" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-4 text-xl font-semibold">Aucun événement annoncé pour le moment</p>
            <p className="mt-2 max-w-md text-encre-doux">
              La prochaine scène se prépare. Inscris-toi pour être prévenu dès qu'elle est annoncée.
            </p>
            <div className="mt-6">
              <BoutonMagnetique vers="/rejoindre">Être tenu informé</BoutonMagnetique>
            </div>
          </Apparition>
        ) : (
          <ul className="grid gap-5 md:grid-cols-3">
            {evenements.map((e, i) => (
              <Apparition as="li" key={e.id} delai={i * 0.1}>
                <CarteEvenement evenement={e} />
              </Apparition>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
