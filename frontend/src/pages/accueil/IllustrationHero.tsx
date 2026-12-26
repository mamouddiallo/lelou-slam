import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/**
 * Les monts du Fouta Djallon en trois couches, et le micro qui « parle ».
 * Au défilement, chaque couche monte à sa propre vitesse (parallaxe, via transform uniquement).
 */
export function IllustrationHero() {
  const ref = useRef<HTMLDivElement>(null);
  const reduit = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const vitesse = (px: number) => (reduit ? 0 : px);
  const yLoin = useTransform(scrollYProgress, [0, 1], [0, vitesse(-30)]);
  const yMilieu = useTransform(scrollYProgress, [0, 1], [0, vitesse(-60)]);
  const yProche = useTransform(scrollYProgress, [0, 1], [0, vitesse(-100)]);
  const yMicro = useTransform(scrollYProgress, [0, 1], [0, vitesse(-150)]);

  return (
    <div ref={ref} className="relative mx-auto aspect-[4/5] w-full max-w-md lg:max-w-none" aria-hidden="true">
      <m.div
        className="absolute inset-0 overflow-hidden rounded-[2.5rem] bg-colline"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      >
        <svg viewBox="0 0 400 500" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          {/* Soleil levant : « pour que Lélouma rayonne » */}
          <circle cx="290" cy="150" r="62" fill="#FFC629" opacity="0.95" />
          <circle cx="290" cy="150" r="96" fill="#FFC629" opacity="0.12" />

          <m.g style={{ y: yLoin }}>
            <path d="M-20 330 L60 240 L120 290 L200 200 L270 270 L330 220 L420 300 L420 520 L-20 520 Z" fill="#4C7A60" />
          </m.g>
          <m.g style={{ y: yMilieu }}>
            <path d="M-20 380 L50 310 L130 360 L210 280 L300 350 L360 310 L420 350 L420 520 L-20 520 Z" fill="#3A6750" />
            <path d="M190 292 L210 280 L232 296 L218 300 L208 292 L200 302 Z" fill="#F6F1E7" opacity="0.9" />
          </m.g>
          <m.g style={{ y: yProche }}>
            <path d="M-20 440 L80 370 L160 420 L250 360 L340 420 L420 390 L420 520 L-20 520 Z" fill="#14231B" />
          </m.g>
        </svg>
      </m.div>

      {/* Micro flottant avec ses ondes sonores (CSS : scale + opacity) */}
      <m.div
        style={{ y: yMicro }}
        className="absolute -bottom-6 -left-4 sm:-left-8"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-creme shadow-[0_30px_60px_-20px_rgba(20,35,27,0.45)] sm:h-44 sm:w-44">
          <span className="onde absolute inset-0 rounded-full border-2 border-projecteur" />
          <span className="onde onde-2 absolute inset-0 rounded-full border-2 border-projecteur" />
          <svg viewBox="0 0 200 200" className="h-24 w-24 sm:h-28 sm:w-28">
            <defs>
              <clipPath id="tete-micro-hero">
                <rect x="68" y="18" width="64" height="96" rx="32" />
              </clipPath>
            </defs>
            <rect x="68" y="18" width="64" height="96" rx="32" fill="#FFC629" />
            <g clipPath="url(#tete-micro-hero)">
              <polygon points="56,116 84,64 98,84 118,48 146,116" fill="#2E5A43" />
              <polygon points="109,62 118,48 127,62" fill="#F6F1E7" />
            </g>
            <g stroke="#14231B" strokeWidth="9" fill="none" strokeLinecap="round">
              <path d="M52 82 v8 a48 48 0 0 0 96 0 v-8" />
              <line x1="100" y1="138" x2="100" y2="168" />
              <line x1="74" y1="174" x2="126" y2="174" />
            </g>
          </svg>
        </div>
      </m.div>
    </div>
  );
}
