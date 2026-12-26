import { m, useReducedMotion, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { Link } from "react-router";

type Variante = "accent" | "fantome" | "clair";

const styles: Record<Variante, string> = {
  accent: "bg-projecteur text-encre hover:bg-projecteur-fonce",
  fantome: "border border-current/25 text-current hover:border-current/60",
  clair: "bg-creme text-encre hover:bg-white",
};

interface Props {
  vers: string;
  children: ReactNode;
  variante?: Variante;
  className?: string;
}

/**
 * Bouton « magnétique » : il suit légèrement le pointeur au survol.
 * Seul transform bouge (x, y) ; désactivé au toucher et en mode animations réduites.
 */
export function BoutonMagnetique({ vers, children, variante = "accent", className = "" }: Props) {
  const reduit = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 15, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 15, mass: 0.4 });

  const bouger = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduit || e.pointerType !== "mouse") return;
    const zone = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - zone.left - zone.width / 2) * 0.25);
    y.set((e.clientY - zone.top - zone.height / 2) * 0.35);
  };
  const relacher = () => {
    x.set(0);
    y.set(0);
  };

  const classes = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold transition-colors duration-300 ${styles[variante]} ${className}`;
  const externe = /^https?:\/\//.test(vers);

  return (
    <m.span style={{ x, y }} className="inline-block" whileTap={{ scale: 0.96 }}>
      {externe ? (
        <a href={vers} className={classes} onPointerMove={bouger} onPointerLeave={relacher} target="_blank" rel="noreferrer">
          {children}
        </a>
      ) : (
        <Link to={vers} className={classes} onPointerMove={bouger} onPointerLeave={relacher}>
          {children}
        </Link>
      )}
    </m.span>
  );
}
