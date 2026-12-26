import { CalendarX2 } from "lucide-react";

import { useEvenementsAVenir } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { CarteEvenement, SqueletteCarte } from "../../components/evenements/CarteEvenement";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { TitreSection } from "../../components/ui/TitreSection";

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
            <SqueletteCarte />
            <SqueletteCarte />
            <SqueletteCarte />
          </div>
        ) : isError || evenements.length === 0 ? (
          <Apparition className="flex flex-col items-center rounded-3xl border-2 border-dashed border-encre/15 px-6 py-16 text-center">
            <CalendarX2 className="h-10 w-10 text-colline" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-4 text-xl font-semibold">Aucun événement annoncé pour le moment</p>
            <p className="mt-2 max-w-md text-encre-doux">
              La prochaine scène se prépare. Inscris-toi pour être prévenu dès qu'elle est annoncée.
            </p>
            <div className="mt-6">
              <BoutonMagnetique vers="/rejoindre?choix=information">Être tenu informé</BoutonMagnetique>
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
