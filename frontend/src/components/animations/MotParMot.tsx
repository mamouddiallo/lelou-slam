import { m } from "motion/react";

interface Props {
  texte: string;
  /** Mots mis en valeur (comparaison sans ponctuation ni majuscules) */
  motsForts?: string[];
  /** Sur fond foncé, le mot fort passe en jaune ; sur fond clair, il est souligné de jaune (lisible) */
  surFonce?: boolean;
  className?: string;
  delaiInitial?: number;
}

const nettoyer = (mot: string) => mot.toLowerCase().replace(/[.,;:!?«»"]/g, "");
const courbe = [0.22, 1, 0.36, 1] as const;

/**
 * Fait apparaître une phrase mot par mot, au rythme d'un texte déclamé.
 * Le texte complet reste lisible par les lecteurs d'écran (aria-label).
 */
export function MotParMot({ texte, motsForts = [], surFonce = false, className, delaiInitial = 0 }: Props) {
  const forts = motsForts.map(nettoyer);
  const mots = texte.split(" ");
  const finDesMots = delaiInitial + mots.length * 0.09 + 0.3;

  return (
    <span className={className} role="text" aria-label={texte}>
      {mots.map((mot, i) => {
        const estFort = forts.includes(nettoyer(mot));
        return (
          <span key={`${mot}-${i}`} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden="true">
            <m.span
              className={`relative isolate inline-block ${estFort && surFonce ? "text-projecteur" : ""}`}
              initial={{ y: "110%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{ duration: 0.65, delay: delaiInitial + i * 0.09, ease: courbe }}
            >
              {estFort && !surFonce && (
                <m.span
                  className="absolute inset-x-[-0.06em] bottom-[0.08em] -z-10 h-[0.32em] origin-left rounded-sm bg-projecteur"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: finDesMots, ease: courbe }}
                />
              )}
              {mot}
            </m.span>
            {i < mots.length - 1 && "\u00a0"}
          </span>
        );
      })}
    </span>
  );
}
