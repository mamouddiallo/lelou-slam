import { ExternalLink, Play } from "lucide-react";
import { useState } from "react";

import { youtubeEmbed } from "../../lib/video";

/**
 * Vidéo YouTube chargée SEULEMENT quand on appuie sur « Lecture » :
 * le lecteur YouTube pèse lourd, on ne le télécharge pas pour rien sur la 3G.
 * Les autres liens (Facebook…) s'ouvrent dans un nouvel onglet.
 */
export function VideoEvenement({ lien, titre }: { lien: string; titre: string }) {
  const [lancee, setLancee] = useState(false);
  const embed = youtubeEmbed(lien);

  if (!embed) {
    return (
      <a
        href={lien}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-12 items-center gap-2 rounded-full bg-encre px-6 font-semibold text-creme hover:bg-encre-doux"
      >
        <Play className="h-4 w-4" aria-hidden="true" /> Regarder la vidéo <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    );
  }

  return (
    <div className="relative aspect-video overflow-hidden rounded-3xl bg-encre">
      {lancee ? (
        <iframe
          src={embed}
          title={`Vidéo : ${titre}`}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setLancee(true)}
          className="group absolute inset-0 flex flex-col items-center justify-center gap-4 text-creme"
          aria-label={`Lire la vidéo : ${titre}`}
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-projecteur text-encre transition-transform duration-300 group-hover:scale-110">
            <Play className="ml-1 h-8 w-8" fill="currentColor" aria-hidden="true" />
          </span>
          <span className="text-sm text-creme/70">Lecture (la vidéo se charge au clic)</span>
        </button>
      )}
    </div>
  );
}
