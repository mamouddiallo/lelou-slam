import { ArrowLeft, Check, ChevronRight, Clock, EyeOff, FileCheck2, FilePen, Send, Undo2 } from "lucide-react";
import { m } from "motion/react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { EtatErreur, EtatVide } from "../../components/commun/Listes";
import { useTitrePage } from "../../hooks/useTitrePage";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";
import { BoutonAction, EnTeteAdmin, Pastille, Segment, Squelette, ilYA } from "../composants/Ui";
import { useArticleAdmin, useArticlesARelire, useArticlesPublies, useDeciderArticle, type ArticleAdmin } from "../hooks";

/* ── File de relecture ────────────────────────────────── */

function CarteArticleAdmin({ article, index }: { article: ArticleAdmin; index: number }) {
  const image = urlMedia(article.image_couverture);
  return (
    <m.li initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.04 }}>
      <Link
        to={`/admin/relecture/${article.slug}`}
        className="group flex items-center gap-4 rounded-3xl bg-white p-3 pr-4 ring-1 ring-encre/8 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg"
      >
        <span className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-colline-clair">
          {image ? (
            <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <FilePen className="m-auto mt-6 h-8 w-8 text-colline" aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-semibold">{article.titre}</span>
          <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-encre-doux">
            {article.auteur_nom && <span>Par {article.auteur_nom}</span>}
            {article.categorie && <span>{article.categorie.nom}</span>}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {article.temps_lecture} min
            </span>
            {article.date_publication && <span>Publié le {dateCourte(article.date_publication)}</span>}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-encre-doux transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </m.li>
  );
}

export function ListeRelecture() {
  useTitrePage("Relecture des articles");
  const [onglet, setOnglet] = useState<"relire" | "publies">("relire");
  const aRelire = useArticlesARelire();
  const publies = useArticlesPublies();
  const requete = onglet === "relire" ? aRelire : publies;

  return (
    <>
      <EnTeteAdmin titre="Relecture des articles" description="Les rédacteurs soumettent leurs articles ici. Lis-les, puis publie-les ou renvoie-les en brouillon." />
      <div className="mb-6">
        <Segment
          etiquette="Articles"
          valeur={onglet}
          onChange={setOnglet}
          options={[
            { valeur: "relire", libelle: "À relire", compte: aRelire.data?.count },
            { valeur: "publies", libelle: "Publiés récemment" },
          ]}
        />
      </div>
      {requete.isError ? (
        <EtatErreur onReessayer={() => requete.refetch()} />
      ) : !requete.data ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Squelette key={i} className="h-26" />
          ))}
        </div>
      ) : requete.data.results.length === 0 ? (
        <EtatVide
          icone={FileCheck2}
          titre={onglet === "relire" ? "Rien à relire 🎉" : "Aucun article publié"}
          texte={onglet === "relire" ? "Quand un rédacteur soumet un article, il apparaît ici." : undefined}
        />
      ) : (
        <ul className="space-y-3">
          {requete.data.results.map((a, i) => (
            <CarteArticleAdmin key={a.id} article={a} index={i} />
          ))}
        </ul>
      )}
    </>
  );
}

/* ── Aperçu et décision ───────────────────────────────── */

export function RelectureArticle() {
  const { slug } = useParams();
  const { data: article, isError, refetch } = useArticleAdmin(slug);
  const decider = useDeciderArticle();
  const [confirmer, setConfirmer] = useState(false);
  useTitrePage(article ? `Relecture · ${article.titre}` : "Relecture");

  if (isError) return <EtatErreur onReessayer={() => refetch()} />;
  if (!article) return <Squelette className="h-96" />;

  const image = urlMedia(article.image_couverture);
  const paragraphes = article.contenu.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const etat = {
    brouillon: <Pastille icone={FilePen} libelle="Brouillon" ton="gris" />,
    relecture: <Pastille icone={Clock} libelle="En relecture" ton="jaune" />,
    publie: <Pastille icone={Check} libelle="Publié" ton="vert-plein" />,
  }[article.statut];

  const agir = (decision: "publier" | "depublier") => {
    setConfirmer(false);
    decider.mutate({ slug: article.slug, decision });
  };

  return (
    <>
      <Link to="/admin/relecture" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-encre-doux hover:text-encre">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tous les articles
      </Link>

      {/* Barre de décision, collée en haut pendant la lecture */}
      <div className="sticky top-16 z-20 -mx-4 mb-8 border-y border-encre/8 bg-creme/90 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-3xl sm:border sm:px-5 lg:top-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {etat}
            {article.auteur_nom && <span className="text-encre-doux">Par {article.auteur_nom}</span>}
          </div>
          <div className="flex flex-wrap gap-2" aria-live="polite">
            {article.statut === "publie" ? (
              <>
                <BoutonAction href={`/articles/${article.slug}`} icone={Send}>
                  Voir en ligne
                </BoutonAction>
                {confirmer ? (
                  <BoutonAction icone={EyeOff} onClick={() => agir("depublier")} enCours={decider.isPending}>
                    Confirmer : retirer du site
                  </BoutonAction>
                ) : (
                  <BoutonAction icone={EyeOff} onClick={() => setConfirmer(true)}>
                    Dépublier
                  </BoutonAction>
                )}
              </>
            ) : (
              <>
                {article.statut === "relecture" && (
                  <BoutonAction icone={Undo2} onClick={() => agir("depublier")} enCours={decider.isPending && decider.variables?.decision === "depublier"}>
                    Renvoyer en brouillon
                  </BoutonAction>
                )}
                <BoutonAction principal icone={Check} onClick={() => agir("publier")} enCours={decider.isPending && decider.variables?.decision === "publier"}>
                  Publier
                </BoutonAction>
              </>
            )}
          </div>
        </div>
        {decider.isError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            L'action a échoué. Réessaie.
          </p>
        )}
        {decider.isSuccess && (
          <m.p className="mt-2 text-sm text-colline" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {decider.data.statut === "publie" ? "Article publié : il est maintenant visible sur le site." : "Article renvoyé en brouillon."}
          </m.p>
        )}
      </div>

      <article className="mx-auto max-w-3xl">
        {article.categorie && <span className="inline-block rounded-full bg-colline-clair px-3 py-1 text-xs font-semibold text-colline">{article.categorie.nom}</span>}
        <h1 className="mt-4 font-titre text-3xl leading-tight font-bold sm:text-5xl">{article.titre}</h1>
        {article.chapo && <p className="mt-5 text-lg leading-relaxed text-encre-doux sm:text-xl">{article.chapo}</p>}
        <p className="mt-4 text-sm text-encre-doux">
          {article.temps_lecture} min de lecture
          {article.date_publication ? ` · publié ${ilYA(article.date_publication)}` : ""}
        </p>
        {image && <img src={image} alt="" className="mt-8 aspect-[16/9] w-full rounded-3xl object-cover" />}
        <div className="mt-8 space-y-5 text-lg leading-[1.8] text-encre/90">
          {paragraphes.map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      </article>
    </>
  );
}
