import { ArrowRight, HandHeart, Mic, PenLine } from "lucide-react";

import { Apparition } from "../../components/animations/Apparition";
import { MotParMot } from "../../components/animations/MotParMot";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";

const choix = [
  { icone: Mic, texte: "Monter sur scène" },
  { icone: PenLine, texte: "Suivre un atelier" },
  { icone: HandHeart, texte: "Devenir bénévole" },
];

export function AppelRejoindre() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
      <Apparition className="relative overflow-hidden rounded-[2.5rem] bg-encre px-6 py-16 text-center text-creme sm:px-12 md:py-24">
        {/* Cercles décoratifs statiques, comme des ondes sonores */}
        <div className="pointer-events-none absolute -bottom-40 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full border border-creme/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-64 left-1/2 h-[46rem] w-[46rem] -translate-x-1/2 rounded-full border border-creme/5" aria-hidden="true" />

        <h2 className="relative mx-auto max-w-3xl text-4xl leading-tight font-bold md:text-6xl">
          <MotParMot texte="Ta voix mérite une scène." motsForts={["scène"]} surFonce />
        </h2>
        <p className="relative mx-auto mt-6 max-w-xl text-lg text-creme/70">
          Inscris-toi en 30 secondes avec ton numéro WhatsApp. L'équipe te recontacte.
        </p>

        <ul className="relative mt-10 flex flex-wrap justify-center gap-3">
          {choix.map(({ icone: Icone, texte }) => (
            <li key={texte} className="flex items-center gap-2 rounded-full border border-creme/15 px-4 py-2 text-sm text-creme/85">
              <Icone className="h-4 w-4 text-projecteur" aria-hidden="true" /> {texte}
            </li>
          ))}
        </ul>

        <div className="relative mt-10">
          <BoutonMagnetique vers="/rejoindre">
            Rejoindre Lelou Slam <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </BoutonMagnetique>
        </div>
      </Apparition>
    </section>
  );
}
