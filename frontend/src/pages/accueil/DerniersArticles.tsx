import { useDerniersArticles } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { CarteArticle } from "../../components/commun/CarteArticle";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { TitreSection } from "../../components/ui/TitreSection";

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
          {articles.map((article, i) => (
            <Apparition as="li" key={article.id} delai={i * 0.1}>
              <CarteArticle article={article} />
            </Apparition>
          ))}
        </ul>
      </div>
    </section>
  );
}
