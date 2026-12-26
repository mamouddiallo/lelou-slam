import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Nombre qui défile de 0 à sa valeur quand il apparaît à l'écran. */
export function Compteur({ valeur, duree = 1.6 }: { valeur: number; duree?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduit = useReducedMotion();
  const [affiche, setAffiche] = useState(0);

  useEffect(() => {
    if (!visible) return;
    if (reduit) {
      setAffiche(valeur);
      return;
    }
    const controle = animate(0, valeur, {
      duration: duree,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setAffiche(Math.round(v)),
    });
    return () => controle.stop();
  }, [visible, valeur, duree, reduit]);

  return (
    <span ref={ref} className="tabular-nums">
      {affiche}
    </span>
  );
}
