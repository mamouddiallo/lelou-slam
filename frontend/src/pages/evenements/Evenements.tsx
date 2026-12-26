import { CalendarX2, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router";

import { useListeEvenements, type Periode } from "../../api/hooks";
import type { TypeEvenement } from "../../api/types";
import { Apparition } from "../../components/animations/Apparition";
import { MotParMot } from "../../components/animations/MotParMot";
import { CarteEvenement, SqueletteCarte } from "../../components/evenements/CarteEvenement";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { useTitrePage } from "../../hooks/useTitrePage";

const types: { valeur: TypeEvenement | undefined; libelle: string }[] = [
  { valeur: undefined, libelle: "Tous" },
  { valeur: "scene_ouverte", libelle: "Scènes ouvertes" },
  { valeur: "atelier", libelle: "Ateliers" },
  { valeur: "competition", libelle: "Compétitions" },
  { valeur: "intervention", libelle: "Interventions scolaires" },
];

export default function Evenements() {
  useTitrePage("Événements");
  // Les filtres sont dans l'adresse : on peut partager « /evenements?periode=passes » sur WhatsApp
  const [parametres, setParametres] = useSearchParams();
  const periode: Periode = parametres.get("periode") === "passes" ? "passes" : "a_venir";
  const type = (parametres.get("type") as TypeEvenement | null) ?? undefined;

  const changer = (cle: string, valeur?: string) => {
    const suivants = new URLSearchParams(parametres);
    if (valeur) suivants.set(cle, valeur);
    else suivants.delete(cle);
    setParametres(suivants, { replace: true, preventScrollReset: true });
  };

  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useListeEvenements(periode, type);
  const evenements = data?.pages.flatMap((p) => p.results) ?? [];
  const total = data?.pages[0]?.count ?? 0;

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-10 sm:px-8 md:pt-16">
        <p className="mb-4 text-sm font-semibold tracking-[0.18em] text-colline uppercase">Agenda</p>
        <h1 className="max-w-3xl text-5xl leading-[1.05] font-bold md:text-7xl">
          <MotParMot texte="Viens écouter, viens slamer." motsForts={["slamer."]} />
        </h1>
        <p className="mt-6 max-w-xl text-lg text-encre-doux">
          Scènes ouvertes, ateliers, compétitions : retrouve tous les rendez-vous de Lelou Slam, et revis les
          précédents en photos.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 md:pb-32">
        {/* Onglets À venir / Passés */}
        <div className="flex flex-col gap-5 border-b border-encre/10 pb-6 md:flex-row md:items-center md:justify-between">
          <div role="tablist" aria-label="Période" className="inline-flex self-start rounded-full bg-creme-fonce p-1">
            {(
              [
                ["a_venir", "À venir"],
                ["passes", "Passés"],
              ] as const
            ).map(([valeur, libelle]) => (
              <button
                key={valeur}
                type="button"
                role="tab"
                aria-selected={periode === valeur}
                onClick={() => changer("periode", valeur === "a_venir" ? undefined : valeur)}
                className={`min-h-11 rounded-full px-5 text-sm font-semibold transition-colors duration-300 ${
                  periode === valeur ? "bg-encre text-creme" : "text-encre-doux hover:text-encre"
                }`}
              >
                {libelle}
              </button>
            ))}
          </div>

          {/* Filtres par type : défilement horizontal sur mobile */}
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <div className="flex gap-2" role="group" aria-label="Type d'événement">
              {types.map((t) => (
                <button
                  key={t.libelle}
                  type="button"
                  aria-pressed={type === t.valeur}
                  onClick={() => changer("type", t.valeur)}
                  className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                    type === t.valeur
                      ? "border-colline bg-colline text-creme"
                      : "border-encre/15 text-encre-doux hover:border-encre/40 hover:text-encre"
                  }`}
                >
                  {t.libelle}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 mb-8 text-sm text-encre-doux" aria-live="polite">
          {isPending ? "Chargement…" : `${total} événement${total > 1 ? "s" : ""}`}
        </p>

        {isPending ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <SqueletteCarte key={i} />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-encre/8">
            <p className="text-xl font-semibold">Impossible de charger l'agenda</p>
            <p className="mt-2 text-encre-doux">Vérifie ta connexion internet.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border border-encre/20 px-5 font-semibold hover:border-encre/50"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Réessayer
            </button>
          </div>
        ) : evenements.length === 0 ? (
          <Apparition className="flex flex-col items-center rounded-3xl border-2 border-dashed border-encre/15 px-6 py-16 text-center">
            <CalendarX2 className="h-10 w-10 text-colline" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-4 text-xl font-semibold">
              {periode === "a_venir" ? "Aucun événement à venir pour le moment" : "Aucun événement passé dans cette catégorie"}
            </p>
            {periode === "a_venir" && (
              <>
                <p className="mt-2 max-w-md text-encre-doux">Inscris-toi pour être prévenu dès que la prochaine scène est annoncée.</p>
                <div className="mt-6">
                  <BoutonMagnetique vers="/rejoindre?choix=information">Être tenu informé</BoutonMagnetique>
                </div>
              </>
            )}
          </Apparition>
        ) : (
          <>
            <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {evenements.map((e, i) => (
                <Apparition as="li" key={e.id} delai={(i % 3) * 0.08}>
                  <CarteEvenement evenement={e} />
                </Apparition>
              ))}
            </ul>
            {hasNextPage && (
              <div className="mt-12 flex justify-center">
                <button
                  type="button"
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-encre/20 px-6 font-semibold transition-colors hover:border-encre/50 disabled:opacity-60"
                >
                  {isFetchingNextPage ? "Chargement…" : "Voir plus d'événements"}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
