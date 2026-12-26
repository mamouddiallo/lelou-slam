import { ArrowUpRight, GraduationCap, Mic, PenLine, Sparkles, Trophy, type LucideIcon } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import { Apparition } from "../../components/animations/Apparition";
import { TitreSection } from "../../components/ui/TitreSection";

interface Activite {
  titre: string;
  texte: string;
  icone: LucideIcon;
  classes: string; // place dans la grille + couleurs
  sombre?: boolean;
}

// Les activités reprennent les objectifs de la présentation officielle de Lelou Slam.
const activites: Activite[] = [
  {
    titre: "Scènes ouvertes",
    texte:
      "Un micro, un public, et ta voix. Débutant ou confirmé, chacun peut venir déclamer son texte devant la jeunesse de Lélouma.",
    icone: Mic,
    classes: "md:col-span-4 md:row-span-2 bg-encre text-creme",
    sombre: true,
  },
  {
    titre: "Ateliers d'écriture",
    texte: "Rimes, rythme, présence sur scène : on apprend à écrire et à dire son texte.",
    icone: PenLine,
    classes: "md:col-span-2 bg-projecteur text-encre",
  },
  {
    titre: "Compétitions",
    texte: "Des tournois pour se dépasser et faire briller sa sous-préfecture.",
    icone: Trophy,
    classes: "md:col-span-2 bg-white text-encre",
  },
  {
    titre: "Interventions scolaires",
    texte: "Le slam comme outil d'éducation, de sensibilisation et de cohésion sociale dans les écoles.",
    icone: GraduationCap,
    classes: "md:col-span-3 bg-colline-clair text-encre",
  },
  {
    titre: "Accompagnement des talents",
    texte: "Révéler, encourager et accompagner les jeunes qui ont quelque chose à dire.",
    icone: Sparkles,
    classes: "md:col-span-3 bg-white text-encre",
  },
];

export function BentoActivites() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
      <TitreSection
        surtitre="Ce que nous faisons"
        titre="Un espace d'expression, de créativité et de partage"
        description="Faire découvrir les potentiels cachés en chacun de nous : c'est le principe de Lelou Slam."
      />

      <div className="grid auto-rows-[minmax(13rem,auto)] gap-4 md:grid-cols-6 md:gap-5">
        {activites.map((a, i) => (
          <Apparition key={a.titre} delai={i * 0.08} className={a.classes.split(" ").filter((c) => c.startsWith("md:")).join(" ")}>
            <m.div
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-7 md:p-8 ${a.classes
                .split(" ")
                .filter((c) => !c.startsWith("md:"))
                .join(" ")} ${a.sombre ? "" : "ring-1 ring-encre/8"}`}
            >
              {/* Ombre portée révélée au survol par opacity (pas d'animation de box-shadow) */}
              <span
                className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 shadow-[0_24px_50px_-20px_rgba(20,35,27,0.35)] transition-opacity duration-500 group-hover:opacity-100"
                aria-hidden="true"
              />
              <a.icone className={`h-8 w-8 ${a.sombre ? "text-projecteur" : ""}`} strokeWidth={1.6} aria-hidden="true" />
              <div className="mt-10">
                <h3 className={`font-bold ${a.sombre ? "text-3xl md:text-5xl" : "text-xl md:text-2xl"}`}>{a.titre}</h3>
                <p className={`mt-3 leading-relaxed ${a.sombre ? "max-w-md text-lg text-creme/70" : "text-encre-doux"}`}>{a.texte}</p>
                {a.sombre && (
                  <Link to="/evenements" className="mt-8 inline-flex items-center gap-2 font-semibold text-projecteur">
                    <span className="lien-anime">Voir les prochaines scènes</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </m.div>
          </Apparition>
        ))}
      </div>
    </section>
  );
}
