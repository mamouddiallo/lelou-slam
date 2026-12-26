import { Newspaper } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";

import { useCategories, useListeArticles } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { CarteArticle } from "../../components/commun/CarteArticle";
import { BoutonVoirPlus, ChampRecherche, Compte, EnTetePage, EtatErreur, EtatVide, useValeurDifferee } from "../../components/commun/Listes";
import { useTitrePage } from "../../hooks/useTitrePage";

export default function Articles() {
  useTitrePage("Articles");
  const [parametres, setParametres] = useSearchParams();
  const categorie = parametres.get("categorie") ?? undefined;
  const [recherche, setRecherche] = useState("");
  const rechercheDifferee = useValeurDifferee(recherche.trim());

  const { data: categories } = useCategories();
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useListeArticles(categorie, rechercheDifferee);
  const articles = data?.pages.flatMap((p) => p.results) ?? [];
  const total = data?.pages[0]?.count ?? 0;

  // Article « à la une » : seulement sur la vue générale, sans filtre ni recherche
  const vueGenerale = !categorie && !rechercheDifferee;
  const une = vueGenerale ? (articles.find((a) => a.est_mis_en_avant) ?? articles[0]) : undefined;
  const autres = une ? articles.filter((a) => a.id !== une.id) : articles;

  const choisirCategorie = (slug?: string) => {
    const suivants = new URLSearchParams(parametres);
    if (slug) suivants.set("categorie", slug);
    else suivants.delete("categorie");
    setParametres(suivants, { replace: true, preventScrollReset: true });
  };

  return (
    <>
      <EnTetePage
        surtitre="Articles"
        titre="Les nouvelles de Lelou Slam."
        motsForts={["nouvelles"]}
        description="Portraits, textes, comptes rendus d'ateliers et vie de la structure : tout ce qui fait vibrer le slam à Lélouma."
      />

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 md:pb-32">
        <div className="flex flex-col gap-5 border-b border-encre/10 pb-6 md:flex-row md:items-center md:justify-between">
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <div className="flex gap-2" role="group" aria-label="Catégorie">
              {[{ slug: undefined, nom: "Toutes", nombre_articles: undefined }, ...(categories ?? [])].map((c) => (
                <button
                  key={c.slug ?? "toutes"}
                  type="button"
                  aria-pressed={categorie === c.slug}
                  onClick={() => choisirCategorie(c.slug)}
                  className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                    categorie === c.slug ? "border-colline bg-colline text-creme" : "border-encre/15 text-encre-doux hover:border-encre/40 hover:text-encre"
                  }`}
                >
                  {c.nom}
                  {c.nombre_articles !== undefined && <span className="ml-1.5 opacity-60">{c.nombre_articles}</span>}
                </button>
              ))}
            </div>
          </div>
          <ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Chercher un article" />
        </div>

        <Compte enCours={isPending} total={total} singulier="article" pluriel="articles" />

        {isPending ? (
          <div className="grid gap-8 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-3xl bg-encre/5" aria-hidden="true" />
            ))}
          </div>
        ) : isError ? (
          <EtatErreur onReessayer={() => refetch()} />
        ) : articles.length === 0 ? (
          <EtatVide
            icone={Newspaper}
            titre={rechercheDifferee ? `Aucun article ne correspond à « ${rechercheDifferee} »` : "Aucun article dans cette catégorie pour le moment"}
          />
        ) : (
          <>
            {une && (
              <Apparition className="mb-16">
                <CarteArticle article={une} une />
              </Apparition>
            )}
            <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {autres.map((a, i) => (
                <Apparition as="li" key={a.id} delai={(i % 3) * 0.08}>
                  <CarteArticle article={a} />
                </Apparition>
              ))}
            </ul>
            <BoutonVoirPlus visible={Boolean(hasNextPage)} enCours={isFetchingNextPage} onClick={() => fetchNextPage()} libelle="Voir plus d'articles" />
          </>
        )}
      </section>
    </>
  );
}
