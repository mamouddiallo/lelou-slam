import { Quote, RotateCw } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";

import { useTalentsAccueil } from "../../api/hooks";
import type { TalentResume } from "../../api/types";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { TitreSection } from "../../components/ui/TitreSection";
import { initiales, urlMedia } from "../../lib/media";

/**
 * Carte qui se retourne (rotateY, transform uniquement) pour révéler un vers du talent.
 * Survol à la souris, ou appui sur le bouton au doigt et au clavier.
 */
function CarteTalent({ talent }: { talent: TalentResume }) {
  const [retournee, setRetournee] = useState(false);
  const reduit = useReducedMotion();
  const photo = urlMedia(talent.photo);
  const aUneCitation = Boolean(talent.citation);

  return (
    <div
      className="group relative aspect-[3/4] [perspective:1200px]"
      onPointerEnter={(e) => e.pointerType === "mouse" && aUneCitation && setRetournee(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setRetournee(false)}
    >
      <m.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        animate={{ rotateY: retournee && !reduit ? 180 : 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Recto : photo ou initiales */}
        <div
          className={`absolute inset-0 flex flex-col justify-end overflow-hidden rounded-3xl bg-colline [backface-visibility:hidden] ${
            retournee && reduit ? "opacity-0" : ""
          }`}
        >
          {photo ? (
            <img src={photo} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center font-titre text-7xl font-bold text-creme/15" aria-hidden="true">
              {initiales(talent.nom_scene)}
            </span>
          )}
          <div className="relative bg-gradient-to-t from-encre/85 to-transparent p-5 pt-16 text-creme">
            <h3 className="text-xl font-bold">
              <Link to={`/talents/${talent.slug}`} className="after:absolute after:inset-0">
                {talent.nom_scene}
              </Link>
            </h3>
            {talent.sous_prefecture && <p className="text-sm text-creme/70">{talent.sous_prefecture}</p>}
          </div>
        </div>

        {/* Verso : le vers du talent */}
        {aUneCitation && (
          <div
            className={`absolute inset-0 flex flex-col justify-end gap-3 rounded-3xl bg-projecteur p-4 pt-16 text-encre [backface-visibility:hidden] sm:p-6 sm:pt-20 ${
              reduit ? (retournee ? "opacity-100" : "opacity-0") : "[transform:rotateY(180deg)]"
            }`}
          >
            <Quote className="absolute top-5 left-4 h-7 w-7 sm:left-6 sm:h-8 sm:w-8" aria-hidden="true" />
            <p className="line-clamp-6 font-titre text-[15px] leading-snug font-semibold sm:text-xl">{talent.citation}</p>
            <p className="text-xs font-semibold sm:text-sm">— {talent.nom_scene}</p>
          </div>
        )}
      </m.div>

      {aUneCitation && (
        <button
          type="button"
          onClick={() => setRetournee((r) => !r)}
          aria-pressed={retournee}
          aria-label={retournee ? `Revenir à la fiche de ${talent.nom_scene}` : `Lire un vers de ${talent.nom_scene}`}
          className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-creme/90 text-encre shadow-sm transition-transform duration-300 hover:rotate-90"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function TalentsEnAvant() {
  const { data } = useTalentsAccueil(4);
  if (!data || data.talents.length === 0) return null; // pas de section vide

  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
      <TitreSection
        surtitre="Nos talents"
        titre="Les voix de Lélouma"
        description="Retourne une carte pour découvrir un vers de chaque slameur."
        action={
          <BoutonMagnetique vers="/talents" variante="fantome">
            Tous les talents
          </BoutonMagnetique>
        }
      />
      <ul className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
        {data.talents.map((t, i) => (
          <Apparition as="li" key={t.id} delai={i * 0.08}>
            <CarteTalent talent={t} />
          </Apparition>
        ))}
      </ul>
    </section>
  );
}
