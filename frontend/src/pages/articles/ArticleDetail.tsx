import { ArrowLeft, Check, Clock, Link as IconeLien, MessageCircle } from "lucide-react";
import { m, useScroll, useSpring } from "motion/react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { ErreurApi } from "../../api/client";
import { useArticle } from "../../api/hooks";
import { Apparition } from "../../components/animations/Apparition";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { useTitrePage } from "../../hooks/useTitrePage";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";
import { EnConstruction } from "../EnConstruction";

/** Boutons de partage : WhatsApp (le réseau de la communauté) et copie du lien. */
function Partage({ titre }: { titre: string }) {
  const [copie, setCopie] = useState(false);
  const adresse = typeof window !== "undefined" ? window.location.href.split("?")[0] : "";
  const lienWhatsapp = `https://wa.me/?text=${encodeURIComponent(`${titre} · ${adresse}?utm_source=whatsapp`)}`;

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(adresse);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      window.prompt("Copie ce lien :", adresse);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-semibold">Partager</span>
      <a
        href={lienWhatsapp}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-colline px-4 text-sm font-semibold text-creme transition-colors hover:bg-encre"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
      </a>
      <button
        type="button"
        onClick={copier}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-encre/15 px-4 text-sm font-semibold transition-colors hover:border-encre/40"
        aria-live="polite"
      >
        {copie ? <Check className="h-4 w-4 text-colline" aria-hidden="true" /> : <IconeLien className="h-4 w-4" aria-hidden="true" />}
        {copie ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}

export default function ArticleDetail() {
  const { slug } = useParams();
  const { data: article, isPending, error } = useArticle(slug);
  useTitrePage(article?.titre);
  // Barre de lecture en haut de l'écran : scaleX suit le défilement (transform uniquement)
  const { scrollYProgress } = useScroll();
  const progression = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });

  if (error instanceof ErreurApi && error.statut === 404) {
    return <EnConstruction titre="Article introuvable" texte="Cet article n'existe pas ou n'est plus en ligne." introuvable />;
  }
  if (error) return <EnConstruction titre="Connexion impossible" texte="Vérifie ta connexion internet puis recharge la page." introuvable />;
  if (isPending || !article) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-5 py-16" aria-label="Chargement">
        <div className="h-5 w-32 rounded bg-encre/5" />
        <div className="mt-6 h-24 rounded bg-encre/5" />
        <div className="mt-10 h-64 rounded-3xl bg-encre/5" />
      </div>
    );
  }

  const image = urlMedia(article.image_couverture);
  // Le contenu est du texte simple : une ligne vide sépare deux paragraphes
  const paragraphes = article.contenu.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <article className="pb-24 md:pb-32">
      <m.div className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-projecteur" style={{ scaleX: progression }} aria-hidden="true" />

      <header className="mx-auto max-w-3xl px-5 pt-8 sm:px-8 md:pt-12">
        <Link to="/articles" className="lien-anime inline-flex items-center gap-2 text-sm font-medium text-encre-doux hover:text-encre">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tous les articles
        </Link>
        <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          {article.categorie && (
            <Link
              to={`/articles?categorie=${article.categorie.slug}`}
              className="mt-8 inline-block rounded-full bg-colline-clair px-3 py-1 text-xs font-semibold text-colline"
            >
              {article.categorie.nom}
            </Link>
          )}
          <h1 className="mt-4 text-4xl leading-[1.08] font-bold md:text-6xl">{article.titre}</h1>
          {article.chapo && <p className="mt-6 text-xl leading-relaxed text-encre-doux">{article.chapo}</p>}
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-encre/10 py-4 text-sm text-encre-doux">
            {article.auteur_nom && <span className="font-semibold text-encre">Par {article.auteur_nom}</span>}
            {article.date_publication && <span>{dateCourte(article.date_publication)}</span>}
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {article.temps_lecture} min de lecture
            </span>
          </p>
        </m.div>
      </header>

      {image && (
        <Apparition className="mx-auto mt-10 max-w-5xl px-5 sm:px-8">
          <img src={image} alt="" className="aspect-[16/9] w-full rounded-3xl object-cover" />
        </Apparition>
      )}

      <div className="mx-auto mt-10 max-w-3xl space-y-6 px-5 text-lg leading-[1.8] text-encre/90 sm:px-8 md:text-xl md:leading-[1.8]">
        {paragraphes.map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>

      <footer className="mx-auto mt-14 max-w-3xl space-y-10 px-5 sm:px-8">
        <div className="border-t border-encre/10 pt-8">
          <Partage titre={article.titre} />
        </div>
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-encre p-7 text-creme md:p-9">
          <p className="font-titre text-2xl font-bold">Envie de faire partie de l'aventure ?</p>
          <BoutonMagnetique vers="/rejoindre">Nous rejoindre</BoutonMagnetique>
        </div>
      </footer>
    </article>
  );
}
