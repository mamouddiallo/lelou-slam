import { useTalentsAccueil } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { CarteTalent } from "../../components/talents/CarteTalent";
import { TitreSection } from "../../components/ui/TitreSection";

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
