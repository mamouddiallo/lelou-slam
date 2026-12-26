import { HandHeart, Lightbulb, Megaphone, Sparkles, Star, Users, type LucideIcon } from "lucide-react";

import { Apparition } from "../../components/animations/Apparition";
import { Compteur } from "../../components/animations/Compteur";
import { MotParMot } from "../../components/animations/MotParMot";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { TitreSection } from "../../components/ui/TitreSection";
import { useTitrePage } from "../../hooks/useTitrePage";

// Contenu repris de la présentation officielle de Lelou Slam.
const objectifs: { texte: string; icone: LucideIcon }[] = [
  { texte: "Faire briller la préfecture de Lélouma à travers ses talents et ses jeunes", icone: Star },
  { texte: "Offrir un espace d'expression, de créativité et de partage aux jeunes", icone: Megaphone },
  { texte: "Révéler, encourager et accompagner les talents locaux", icone: Sparkles },
  { texte: "Promouvoir la culture, l'art oratoire et le slam comme outils d'éducation, de sensibilisation et de cohésion sociale", icone: Lightbulb },
];

const valeurs = ["Bénévolat", "Solidarité", "Engagement", "Créativité", "Esprit communautaire"];

export default function QuiSommesNous() {
  useTitrePage("Qui sommes-nous");

  return (
    <>
      {/* Introduction */}
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-20 sm:px-8 md:pt-16 md:pb-28">
        <p className="mb-4 text-sm font-semibold tracking-[0.18em] text-colline uppercase">Qui sommes-nous</p>
        <h1 className="max-w-4xl text-5xl leading-[1.05] font-bold md:text-7xl">
          <MotParMot texte="Faire découvrir les potentiels cachés en chacun de nous." motsForts={["potentiels"]} />
        </h1>
        <div className="mt-12 grid gap-10 md:grid-cols-12">
          <Apparition className="space-y-5 text-lg leading-relaxed text-encre-doux md:col-span-7">
            <p>
              <strong className="text-encre">Lelou Slam</strong> est une structure de bénévolat communautaire de la préfecture de
              Lélouma, créée en 2023. Elle s'est détachée de la ligue régionale de slam, elle-même rattachée au Slam national.
            </p>
            <p>
              Elle est portée par un jeune dynamique, <strong className="text-encre">Mamadou Dian Diallo</strong>, de la
              sous-préfecture de Diountou, et fonctionne grâce à l'engagement bénévole de ses membres.
            </p>
          </Apparition>
          <Apparition delai={0.1} className="grid grid-cols-2 gap-4 md:col-span-5">
            <div className="rounded-3xl bg-encre p-6 text-creme">
              <p className="font-titre text-5xl font-bold">
                <Compteur valeur={31} />
              </p>
              <p className="mt-2 text-sm text-creme/70">membres bénévoles</p>
            </div>
            <div className="rounded-3xl bg-projecteur p-6">
              <p className="font-titre text-5xl font-bold">2023</p>
              <p className="mt-2 text-sm">année de création</p>
            </div>
          </Apparition>
        </div>
      </section>

      {/* Objectifs */}
      <section className="bg-creme-fonce/60">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
          <TitreSection surtitre="Nos objectifs" titre="Pourquoi nous existons" />
          <ul className="grid gap-5 md:grid-cols-2">
            {objectifs.map(({ texte, icone: Icone }, i) => (
              <Apparition as="li" key={texte} delai={i * 0.08} className="flex gap-5 rounded-3xl bg-white p-7 ring-1 ring-encre/8">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-colline text-creme">
                  <Icone className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <p className="pt-1 text-lg leading-relaxed">{texte}</p>
              </Apparition>
            ))}
          </ul>
        </div>
      </section>

      {/* Valeurs et organisation */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
        <div className="grid gap-16 md:grid-cols-2">
          <div>
            <TitreSection surtitre="Nos valeurs" titre="Ce qui nous guide" />
            <ul className="flex flex-wrap gap-3">
              {valeurs.map((valeur, i) => (
                <Apparition as="li" key={valeur} delai={i * 0.06}>
                  <span className="inline-flex items-center gap-2 rounded-full border-2 border-colline px-5 py-3 font-titre text-lg font-semibold text-colline">
                    <HandHeart className="h-5 w-5" aria-hidden="true" /> {valeur}
                  </span>
                </Apparition>
              ))}
            </ul>
          </div>
          <div>
            <TitreSection surtitre="Notre organisation" titre="Une équipe de bénévoles" />
            <Apparition className="rounded-3xl bg-white p-7 ring-1 ring-encre/8 md:p-9">
              <Users className="h-8 w-8 text-colline" strokeWidth={1.6} aria-hidden="true" />
              <p className="mt-5 text-lg leading-relaxed text-encre-doux">
                La structure fonctionne grâce à l'engagement bénévole de ses membres, réunis dans un groupe de coordination,
                avec un bureau exécutif qui pilote les activités.
              </p>
            </Apparition>
          </div>
        </div>
      </section>

      {/* Message */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 md:pb-32">
        <Apparition className="relative overflow-hidden rounded-[2.5rem] bg-colline px-6 py-16 text-center text-creme sm:px-12 md:py-24">
          <p className="text-sm font-semibold tracking-[0.18em] text-projecteur uppercase">Notre message</p>
          <p className="mx-auto mt-6 max-w-3xl font-titre text-3xl leading-snug font-bold md:text-5xl">
            « Chaque jeune porte en lui un talent. Notre mission est de le révéler pour que Lélouma rayonne. »
          </p>
          <div className="mt-10">
            <BoutonMagnetique vers="/rejoindre">Rejoindre l'aventure</BoutonMagnetique>
          </div>
        </Apparition>
      </section>
    </>
  );
}
