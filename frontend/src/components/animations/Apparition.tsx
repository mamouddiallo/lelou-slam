import { m } from "motion/react";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
  /** Décalage en secondes, pour faire apparaître des cartes les unes après les autres */
  delai?: number;
  as?: "div" | "section" | "li" | "article";
}

/**
 * Fondu + léger glissement vers le haut quand l'élément entre à l'écran.
 * Une seule fois (once) : on ne rejoue pas l'animation en remontant la page.
 */
export function Apparition({ children, className, delai = 0, as = "div" }: Props) {
  const Balise = m[as];
  return (
    <Balise
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, delay: delai, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Balise>
  );
}
