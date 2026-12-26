import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { PhotoEvenement } from "../../api/types";
import { urlMedia } from "../../lib/media";

/**
 * Galerie de photos en grille + visionneuse plein écran.
 * Visionneuse : flèches, touche Échap, flèches du clavier, et glissement du doigt sur mobile.
 */
export function Galerie({ photos, titre }: { photos: PhotoEvenement[]; titre: string }) {
  const [ouverte, setOuverte] = useState<number | null>(null);
  const boutonFermer = useRef<HTMLButtonElement>(null);
  const declencheur = useRef<HTMLElement | null>(null);
  const departDoigt = useRef<number | null>(null);

  const fermer = useCallback(() => {
    setOuverte(null);
    declencheur.current?.focus(); // on rend le focus à la vignette cliquée
  }, []);
  const aller = useCallback(
    (sens: 1 | -1) => setOuverte((i) => (i === null ? i : (i + sens + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (ouverte === null) return;
    boutonFermer.current?.focus();
    document.body.style.overflow = "hidden";
    const clavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer();
      if (e.key === "ArrowRight") aller(1);
      if (e.key === "ArrowLeft") aller(-1);
    };
    window.addEventListener("keydown", clavier);
    return () => {
      window.removeEventListener("keydown", clavier);
      document.body.style.overflow = "";
    };
  }, [ouverte, fermer, aller]);

  if (photos.length === 0) return null;
  const photo = ouverte !== null ? photos[ouverte] : null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {photos.map((p, i) => (
          <li key={p.id} className={i === 0 && photos.length > 2 ? "col-span-2 row-span-2" : ""}>
            <button
              type="button"
              onClick={(e) => {
                declencheur.current = e.currentTarget;
                setOuverte(i);
              }}
              className="group block aspect-square w-full overflow-hidden rounded-2xl bg-colline-clair"
              aria-label={`Agrandir la photo ${i + 1}${p.legende ? ` : ${p.legende}` : ""}`}
            >
              <img
                src={urlMedia(p.image) ?? ""}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {photo && ouverte !== null && (
          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={`Photos : ${titre}`}
            className="fixed inset-0 z-[70] flex flex-col bg-encre/95"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={fermer}
            onTouchStart={(e) => (departDoigt.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (departDoigt.current === null) return;
              const ecart = e.changedTouches[0].clientX - departDoigt.current;
              if (Math.abs(ecart) > 50) aller(ecart < 0 ? 1 : -1);
              departDoigt.current = null;
            }}
          >
            <div className="flex items-center justify-between p-4 text-creme">
              <p className="text-sm text-creme/70" aria-live="polite">
                {ouverte + 1} / {photos.length}
              </p>
              <button
                ref={boutonFermer}
                type="button"
                onClick={fermer}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-creme/10 hover:bg-creme/20"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center px-4 pb-4" onClick={(e) => e.stopPropagation()}>
              <AnimatePresence mode="wait" initial={false}>
                <m.figure
                  key={photo.id}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                  className="flex max-h-full flex-col items-center"
                >
                  <img src={urlMedia(photo.image) ?? ""} alt={photo.legende || `Photo ${ouverte + 1}`} className="max-h-[75vh] w-auto rounded-xl object-contain" />
                  {photo.legende && <figcaption className="mt-4 text-center text-creme/80">{photo.legende}</figcaption>}
                </m.figure>
              </AnimatePresence>

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => aller(-1)}
                    className="absolute left-2 hidden h-12 w-12 items-center justify-center rounded-full bg-creme/10 text-creme hover:bg-creme/20 sm:flex"
                    aria-label="Photo précédente"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => aller(1)}
                    className="absolute right-2 hidden h-12 w-12 items-center justify-center rounded-full bg-creme/10 text-creme hover:bg-creme/20 sm:flex"
                    aria-label="Photo suivante"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
