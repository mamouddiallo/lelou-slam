import { MicOff } from "lucide-react";
import { useState } from "react";

import { useListeTalents } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonVoirPlus, ChampRecherche, Compte, EnTetePage, EtatErreur, EtatVide, useValeurDifferee } from "../../components/commun/Listes";
import { CarteTalent } from "../../components/talents/CarteTalent";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { useTitrePage } from "../../hooks/useTitrePage";

export default function Talents() {
  useTitrePage("Talents");
  const [recherche, setRecherche] = useState("");
  const rechercheDifferee = useValeurDifferee(recherche.trim());
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useListeTalents(rechercheDifferee);
  const talents = data?.pages.flatMap((p) => p.results) ?? [];
  const total = data?.pages[0]?.count ?? 0;

  return (
    <>
      <EnTetePage
        surtitre="Nos talents"
        titre="Les voix de Lélouma."
        motsForts={["voix"]}
        description="Des jeunes de la préfecture qui ont osé prendre le micro. Retourne une carte pour lire un de leurs vers."
      />

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 md:pb-32">
        <div className="border-b border-encre/10 pb-6">
          <ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Chercher un talent" />
        </div>
        <Compte enCours={isPending} total={total} singulier="talent" pluriel="talents" />

        {isPending ? (
          <div className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-encre/5" aria-hidden="true" />
            ))}
          </div>
        ) : isError ? (
          <EtatErreur onReessayer={() => refetch()} />
        ) : talents.length === 0 ? (
          <EtatVide
            icone={MicOff}
            titre={rechercheDifferee ? `Aucun talent ne correspond à « ${rechercheDifferee} »` : "Les premiers talents arrivent bientôt"}
            texte={rechercheDifferee ? undefined : "Toi aussi, tu as quelque chose à dire ?"}
            action={!rechercheDifferee && <BoutonMagnetique vers="/rejoindre?choix=slameur">Monter sur scène</BoutonMagnetique>}
          />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
              {talents.map((t, i) => (
                <Apparition as="li" key={t.id} delai={(i % 4) * 0.06}>
                  <CarteTalent talent={t} />
                </Apparition>
              ))}
            </ul>
            <BoutonVoirPlus visible={Boolean(hasNextPage)} enCours={isFetchingNextPage} onClick={() => fetchNextPage()} libelle="Voir plus de talents" />
          </>
        )}
      </section>
    </>
  );
}
