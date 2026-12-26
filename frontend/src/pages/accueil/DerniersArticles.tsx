import { ArrowUpRight, Clock } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import { useDerniersArticles } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { TitreSection } from "../../components/ui/TitreSection";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";

export function DerniersArticles() {
  const { data: articles } = useDerniersArticles(3);
  if (!articles || articles.length === 0) return null; // pas de section vide

  return (
    <section className="bg-white/50">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 md:py-32">
        <TitreSection
          surtitre="À lire"
          titre="Les dernières nouvelles"
          action={
            <BoutonMagnetique vers="/articles" variante="fantome">
              Tous les articles
            </BoutonMagnetique>
          }
        />
        <ul className="grid gap-8 md:grid-cols-3">
          {articles.map((article, i) => {
            const image = urlMedia(article.image_couverture);
            return (
              <Apparition as="li" key={article.id} delai={i * 0.1}>
                <m.article whileHover="survol" className="group relative">
                  <div className="aspect-[16/10] overflow-hidden rounded-3xl bg-colline-clair">
                    {image ? (
                      <m.img
                        src={image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                        variants={{ survol: { scale: 1.05 } }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      />
                    ) : (
                      <div className="flex h-full items-end bg-[radial-gradient(circle_at_80%_20%,#ffc629_0,#ffc629_18%,transparent_19%)] p-5">
                        <span className="font-titre text-5xl font-bold text-colline/25">{article.categorie?.nom ?? "Lelou Slam"}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-5 flex items-center gap-3 text-sm text-encre-doux">
                    {article.categorie && <span className="font-semibold text-colline">{article.categorie.nom}</span>}
                    {article.date_publication && <span>{dateCourte(article.date_publication)}</span>}
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {article.temps_lecture} min
                    </span>
                  </div>
                  <h3 className="mt-2 flex items-start justify-between gap-3 text-xl font-bold">
                    <Link to={`/articles/${article.slug}`} className="after:absolute after:inset-0">
                      {article.titre}
                    </Link>
                    <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </h3>
                  {article.chapo && <p className="mt-2 line-clamp-2 text-encre-doux">{article.chapo}</p>}
                </m.article>
              </Apparition>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
