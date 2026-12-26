import { ArrowRight, Camera, MapPin, Users } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import type { EvenementResume } from "../../api/types";
import { decouperDate } from "../../lib/dates";
import { urlMedia } from "../../lib/media";

/** Carte d'un événement, à venir ou passé. Toute la carte est cliquable. */
export function CarteEvenement({ evenement }: { evenement: EvenementResume }) {
  const date = decouperDate(evenement.date_debut);
  const complet = evenement.places_restantes === 0;
  const image = urlMedia(evenement.image_couverture);
  const passe = evenement.est_passe;

  return (
    <m.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-encre/8"
    >
      {image && (
        <div className="aspect-[16/9] overflow-hidden bg-colline-clair">
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${passe ? "grayscale-[30%]" : ""}`}
          />
        </div>
      )}

      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div
            className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl ${
              passe ? "bg-creme-fonce text-encre-doux" : "bg-colline text-creme"
            }`}
          >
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
            {date.complete}
            {!passe && ` · ${date.heure}`}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> {evenement.lieu}
          </li>
          {!passe && evenement.places_restantes !== null && (
            <li className={`flex items-center gap-2 ${complet ? "font-semibold text-amber-700" : ""}`}>
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              {complet ? "Complet : liste d'attente" : `${evenement.places_restantes} places restantes`}
            </li>
          )}
          {passe && evenement.nombre_photos > 0 && (
            <li className="flex items-center gap-2">
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" /> {evenement.nombre_photos} photos
            </li>
          )}
        </ul>

        <span className="mt-auto flex items-center gap-2 pt-6 font-semibold text-colline">
          {passe ? "Voir le retour" : evenement.inscription_possible ? "S'inscrire" : "Voir le détail"}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </m.article>
  );
}

export function SqueletteCarte() {
  return <div className="h-72 animate-pulse rounded-3xl bg-encre/5" aria-hidden="true" />;
}
