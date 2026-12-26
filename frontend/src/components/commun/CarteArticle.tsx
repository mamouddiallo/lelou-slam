import { ArrowUpRight, Clock } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import type { ArticleResume } from "../../api/types";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";

/** Carte d'article. « une » = grand format horizontal pour l'article à la une. */
export function CarteArticle({ article, une = false }: { article: ArticleResume; une?: boolean }) {
  const image = urlMedia(article.image_couverture);
  return (
    <m.article whileHover="survol" className={`group relative ${une ? "grid gap-6 md:grid-cols-2 md:items-center md:gap-10" : ""}`}>
      <div className={`overflow-hidden rounded-3xl bg-colline-clair ${une ? "aspect-[16/10] md:aspect-[4/3]" : "aspect-[16/10]"}`}>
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
            <span className={`font-titre font-bold text-colline/25 ${une ? "text-6xl" : "text-5xl"}`}>{article.categorie?.nom ?? "Lelou Slam"}</span>
          </div>
        )}
      </div>
      <div>
        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-encre-doux ${une ? "" : "mt-5"}`}>
          {une && <span className="rounded-full bg-projecteur px-3 py-1 text-xs font-bold text-encre">À la une</span>}
          {article.categorie && <span className="font-semibold text-colline">{article.categorie.nom}</span>}
          {article.date_publication && <span>{dateCourte(article.date_publication)}</span>}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {article.temps_lecture} min
          </span>
        </div>
        <h3 className={`mt-2 flex items-start justify-between gap-3 font-bold ${une ? "text-3xl md:text-4xl" : "text-xl"}`}>
          <Link to={`/articles/${article.slug}`} className="after:absolute after:inset-0">
            {article.titre}
          </Link>
          <ArrowUpRight
            className="mt-1 h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </h3>
        {article.chapo && <p className={`mt-3 text-encre-doux ${une ? "text-lg" : "line-clamp-2"}`}>{article.chapo}</p>}
      </div>
    </m.article>
  );
}
