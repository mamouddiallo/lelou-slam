import { ArrowRight, CalendarDays } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import { useEvenementsAVenir } from "../../api/hooks";
import { MotParMot } from "../../components/animations/MotParMot";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { decouperDate } from "../../lib/dates";
import { IllustrationHero } from "./IllustrationHero";

const apparaitre = (delai: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay: delai, ease: [0.22, 1, 0.36, 1] as const },
});

export function Hero() {
  const { data } = useEvenementsAVenir(1);
  const prochain = data?.evenements[0];

  return (
    <section className="relative overflow-hidden">
      {/* Halo décoratif fixe (aucune animation) */}
      <div className="pointer-events-none absolute -top-40 -right-40 h-[36rem] w-[36rem] rounded-full bg-colline-clair blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pt-10 pb-24 sm:px-8 md:pt-16 lg:grid-cols-12 lg:gap-12 lg:pb-32">
        <div className="lg:col-span-7">
          <m.p {...apparaitre(0)} className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-encre/10 bg-white/60 px-4 py-2 text-sm font-medium text-encre-doux">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-colline opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-colline" />
            </span>
            Préfecture de Lélouma · depuis 2023
          </m.p>

          <h1 className="text-[2.9rem] leading-[1.02] font-bold sm:text-6xl lg:text-7xl xl:text-[5.2rem]">
            <MotParMot texte="Chaque jeune porte en lui un talent." motsForts={["talent"]} delaiInitial={0.15} />
          </h1>

          <m.p {...apparaitre(0.9)} className="mt-7 max-w-xl text-lg leading-relaxed text-encre-doux md:text-xl">
            Lelou Slam révèle les voix de la jeunesse de Lélouma : scènes ouvertes, ateliers d'écriture et
            accompagnement des talents, pour que la préfecture rayonne.
          </m.p>

          <m.div {...apparaitre(1.05)} className="mt-10 flex flex-wrap items-center gap-3">
            <BoutonMagnetique vers="/rejoindre?choix=slameur">
              Monter sur scène <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </BoutonMagnetique>
            <BoutonMagnetique vers="/evenements" variante="fantome">
              Voir les événements
            </BoutonMagnetique>
          </m.div>

          {prochain && (
            <m.div {...apparaitre(1.2)}>
              <Link
                to={`/evenements/${prochain.slug}`}
                className="group mt-12 inline-flex items-center gap-4 rounded-2xl border border-encre/10 bg-white/70 p-3 pr-5 transition-colors hover:border-encre/25"
              >
                <span className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-encre text-creme">
                  <span className="font-titre text-lg leading-none font-bold">{decouperDate(prochain.date_debut).jour}</span>
                  <span className="text-[10px] tracking-wide uppercase">{decouperDate(prochain.date_debut).mois}</span>
                </span>
                <span className="text-sm">
                  <span className="flex items-center gap-1.5 text-encre-doux">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Prochain rendez-vous
                  </span>
                  <span className="block font-semibold">{prochain.titre}</span>
                </span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </m.div>
          )}
        </div>

        <div className="lg:col-span-5">
          <IllustrationHero />
        </div>
      </div>
    </section>
  );
}
