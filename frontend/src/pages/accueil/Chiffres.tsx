import { useEvenementsAVenir, useTalentsAccueil } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { Compteur } from "../../components/animations/Compteur";

/** Bandeau de chiffres clés. Les chiffres « en direct » viennent de l'API. */
export function Chiffres() {
  const { data: evenements } = useEvenementsAVenir();
  const { data: talents } = useTalentsAccueil();

  const chiffres = [
    { valeur: 31, libelle: "membres bénévoles" },
    { valeur: 2023, libelle: "année de création", fixe: true },
    { valeur: talents?.total, libelle: "talents révélés" },
    { valeur: evenements?.total, libelle: "événements à venir" },
  ];

  return (
    <section className="border-y border-encre/10 bg-white/50" aria-label="Lelou Slam en chiffres">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 py-12 sm:px-8 md:grid-cols-4 md:py-16">
        {chiffres.map((c, i) => (
          <Apparition key={c.libelle} delai={i * 0.08} className="text-center md:border-l md:border-encre/10 md:first:border-l-0">
            <p className="font-titre text-4xl font-bold md:text-5xl">
              {c.valeur === undefined ? "–" : c.fixe ? c.valeur : <Compteur valeur={c.valeur} />}
            </p>
            <p className="mt-2 text-sm text-encre-doux">{c.libelle}</p>
          </Apparition>
        ))}
      </div>
    </section>
  );
}
