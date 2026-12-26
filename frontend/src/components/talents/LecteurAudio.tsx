import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const formater = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/**
 * Lecteur audio léger aux couleurs du site.
 * preload="none" : le fichier n'est téléchargé que si on appuie sur Lecture (économise la 3G).
 * La barre de progression avance avec scaleX (transform) : fluide même sur un petit téléphone.
 */
export function LecteurAudio({ source, titre }: { source: string; titre: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const idPosition = useId();
  const [enLecture, setEnLecture] = useState(false);
  const [position, setPosition] = useState(0);
  const [duree, setDuree] = useState(0);
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    // Un seul extrait à la fois : on met en pause les autres lecteurs de la page
    const pauseAutres = (e: Event) => e.target !== element && element.pause();
    document.addEventListener("play", pauseAutres, true);
    return () => document.removeEventListener("play", pauseAutres, true);
  }, []);

  const basculer = async () => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      setChargement(true);
      try {
        await element.play();
      } finally {
        setChargement(false);
      }
    } else element.pause();
  };

  const progression = duree ? position / duree : 0;

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-encre p-3 pr-5 text-creme">
      <audio
        ref={audio}
        src={source}
        preload="none"
        onPlay={() => setEnLecture(true)}
        onPause={() => setEnLecture(false)}
        onEnded={() => setEnLecture(false)}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuree(e.currentTarget.duration)}
      />
      <button
        type="button"
        onClick={basculer}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-projecteur text-encre transition-transform duration-200 hover:scale-105 active:scale-95"
        aria-label={enLecture ? `Mettre en pause : ${titre}` : `Écouter : ${titre}`}
      >
        {chargement ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-encre/30 border-t-encre" aria-hidden="true" />
        ) : enLecture ? (
          <Pause className="h-5 w-5" fill="currentColor" aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-5 w-5" fill="currentColor" aria-hidden="true" />
        )}
      </button>
      <div className="min-w-0 flex-1">
        <label className="sr-only" htmlFor={idPosition}>
          Position dans l'extrait
        </label>
        <div className="relative h-1.5 overflow-hidden rounded-full bg-creme/20">
          <div className="absolute inset-0 origin-left rounded-full bg-projecteur" style={{ transform: `scaleX(${progression})` }} />
          <input
            id={idPosition}
            type="range"
            min={0}
            max={duree || 0}
            step={0.1}
            value={position}
            onChange={(e) => {
              if (audio.current) audio.current.currentTime = Number(e.target.value);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            disabled={!duree}
          />
        </div>
        <p className="mt-2 text-xs text-creme/60 tabular-nums">
          {formater(position)} / {duree ? formater(duree) : "–:––"}
        </p>
      </div>
    </div>
  );
}
