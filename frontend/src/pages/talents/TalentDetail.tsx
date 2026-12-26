import { ArrowLeft, ExternalLink, FileText, Headphones, MapPin, Play, Quote } from "lucide-react";
import { m } from "motion/react";
import { Link, useParams } from "react-router";

import { ErreurApi } from "../../api/client";
import { useTalent } from "../../api/hooks";
import type { Extrait } from "../../api/types";
import { Apparition } from "../../components/animations/Apparition";
import { VideoEvenement } from "../../components/evenements/VideoEvenement";
import { LecteurAudio } from "../../components/talents/LecteurAudio";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import { useTitrePage } from "../../hooks/useTitrePage";
import { initiales, urlMedia } from "../../lib/media";
import { EnConstruction } from "../EnConstruction";

const icones = { audio: Headphones, video: Play, texte: FileText };

function BlocExtrait({ extrait }: { extrait: Extrait }) {
  const Icone = icones[extrait.type];
  const audio = urlMedia(extrait.fichier_audio);
  return (
    <div className="rounded-3xl bg-white p-6 ring-1 ring-encre/8 md:p-7">
      <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-colline">
        <Icone className="h-4 w-4" aria-hidden="true" /> {extrait.type_libelle}
      </p>
      <h3 className="mb-5 text-xl font-bold">{extrait.titre}</h3>
      {extrait.type === "audio" && audio && <LecteurAudio source={audio} titre={extrait.titre} />}
      {extrait.type === "video" && extrait.lien_video && <VideoEvenement lien={extrait.lien_video} titre={extrait.titre} />}
      {extrait.type === "texte" && (
        <blockquote className="border-l-4 border-projecteur pl-5 font-titre text-lg leading-relaxed whitespace-pre-line md:text-xl">
          {extrait.texte}
        </blockquote>
      )}
    </div>
  );
}

export default function TalentDetail() {
  const { slug } = useParams();
  const { data: talent, isPending, error } = useTalent(slug);
  useTitrePage(talent?.nom_scene);

  if (error instanceof ErreurApi && error.statut === 404) {
    return <EnConstruction titre="Talent introuvable" texte="Cette fiche n'existe pas ou n'est plus en ligne." introuvable />;
  }
  if (error) return <EnConstruction titre="Connexion impossible" texte="Vérifie ta connexion internet puis recharge la page." introuvable />;
  if (isPending || !talent) {
    return (
      <div className="mx-auto grid max-w-7xl animate-pulse gap-10 px-5 py-16 sm:px-8 md:grid-cols-12" aria-label="Chargement">
        <div className="aspect-[3/4] rounded-3xl bg-encre/5 md:col-span-5" />
        <div className="space-y-4 md:col-span-7">
          <div className="h-14 w-2/3 rounded bg-encre/5" />
          <div className="h-32 rounded bg-encre/5" />
        </div>
      </div>
    );
  }

  const photo = urlMedia(talent.photo);
  const reseaux = [
    { lien: talent.lien_facebook, nom: "Facebook" },
    { lien: talent.lien_instagram, nom: "Instagram" },
    { lien: talent.lien_youtube, nom: "YouTube" },
    { lien: talent.lien_tiktok, nom: "TikTok" },
  ].filter((r) => r.lien);

  return (
    <article className="mx-auto max-w-7xl px-5 pt-8 pb-24 sm:px-8 md:pt-12 md:pb-32">
      <Link to="/talents" className="lien-anime inline-flex items-center gap-2 text-sm font-medium text-encre-doux hover:text-encre">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tous les talents
      </Link>

      <div className="mt-8 grid gap-10 md:grid-cols-12 md:gap-14">
        {/* Portrait */}
        <m.div
          className="md:col-span-5"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="relative aspect-[3/4] overflow-hidden rounded-[2rem] bg-colline md:sticky md:top-28">
            {photo ? (
              <img src={photo} alt={`Portrait de ${talent.nom_scene}`} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center font-titre text-[8rem] font-bold text-creme/15" aria-hidden="true">
                {initiales(talent.nom_scene)}
              </span>
            )}
          </div>
        </m.div>

        {/* Présentation et extraits */}
        <div className="md:col-span-7">
          <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}>
            <h1 className="text-5xl leading-[1.05] font-bold md:text-6xl">{talent.nom_scene}</h1>
            {talent.sous_prefecture && (
              <p className="mt-4 flex items-center gap-2 text-encre-doux">
                <MapPin className="h-4 w-4 text-colline" aria-hidden="true" /> {talent.sous_prefecture}
              </p>
            )}
          </m.div>

          {talent.citation && (
            <Apparition className="mt-10 rounded-3xl bg-projecteur p-7 md:p-9">
              <Quote className="h-8 w-8" aria-hidden="true" />
              <p className="mt-4 font-titre text-2xl leading-snug font-semibold md:text-3xl">{talent.citation}</p>
            </Apparition>
          )}

          {talent.bio && (
            <Apparition className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">Son histoire</h2>
              <p className="text-lg leading-relaxed whitespace-pre-line text-encre-doux">{talent.bio}</p>
            </Apparition>
          )}

          {reseaux.length > 0 && (
            <Apparition className="mt-8 flex flex-wrap gap-2">
              {reseaux.map((r) => (
                <a
                  key={r.nom}
                  href={r.lien}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-encre/15 px-4 text-sm font-semibold transition-colors hover:border-encre/40"
                >
                  {r.nom} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </Apparition>
          )}

          {talent.extraits.length > 0 && (
            <section className="mt-14">
              <h2 className="mb-6 text-2xl font-bold">Ses textes et performances</h2>
              <ul className="space-y-5">
                {talent.extraits.map((extrait, i) => (
                  <Apparition as="li" key={extrait.id} delai={i * 0.06}>
                    <BlocExtrait extrait={extrait} />
                  </Apparition>
                ))}
              </ul>
            </section>
          )}

          <Apparition className="mt-14 flex flex-col items-start gap-4 rounded-3xl bg-encre p-7 text-creme md:p-9">
            <p className="font-titre text-2xl font-bold">Toi aussi, tu as quelque chose à dire ?</p>
            <BoutonMagnetique vers="/rejoindre?choix=slameur">Monter sur scène</BoutonMagnetique>
          </Apparition>
        </div>
      </div>
    </article>
  );
}
