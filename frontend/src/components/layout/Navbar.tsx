import { Menu, X } from "lucide-react";
import { AnimatePresence, m, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { BoutonMagnetique } from "../ui/BoutonMagnetique";
import { Logo } from "../ui/Logo";
import { liensNavigation } from "./navigation";

/**
 * Barre de navigation collante en verre dépoli.
 * Le fond et l'ombre apparaissent en fondu (opacity) dès qu'on fait défiler la page.
 */
export function Navbar() {
  const { scrollY } = useScroll();
  const [defile, setDefile] = useState(false);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const { pathname } = useLocation();

  useMotionValueEvent(scrollY, "change", (y) => setDefile(y > 12));
  useEffect(() => setMenuOuvert(false), [pathname]); // ferme le menu à chaque changement de page

  useEffect(() => {
    document.body.style.overflow = menuOuvert ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOuvert]);

  return (
    <header className="sticky top-0 z-50">
      {/* Fond en verre : son opacité suit le défilement, sans animer de propriété coûteuse */}
      <div
        className={`absolute inset-0 border-b border-encre/8 bg-creme/75 shadow-[0_8px_30px_-12px_rgba(20,35,27,0.18)] backdrop-blur-xl transition-opacity duration-500 ${
          defile || menuOuvert ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />
      <nav className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8 md:h-20" aria-label="Navigation principale">
        <Link to="/" aria-label="Lelou Slam, accueil" className="relative z-10">
          <Logo />
        </Link>

        <ul className="hidden items-center gap-8 lg:flex">
          {liensNavigation.map((lien) => (
            <li key={lien.vers}>
              <NavLink to={lien.vers} className="lien-anime text-[15px] font-medium text-encre-doux transition-colors hover:text-encre aria-[current=page]:text-encre">
                {lien.libelle}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden lg:block">
          <BoutonMagnetique vers="/rejoindre">Nous rejoindre</BoutonMagnetique>
        </div>

        <button
          type="button"
          className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full lg:hidden"
          onClick={() => setMenuOuvert((o) => !o)}
          aria-expanded={menuOuvert}
          aria-controls="menu-mobile"
          aria-label={menuOuvert ? "Fermer le menu" : "Ouvrir le menu"}
        >
          {menuOuvert ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      <AnimatePresence>
        {menuOuvert && (
          <m.div
            id="menu-mobile"
            className="absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto bg-creme pb-10 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <ul className="flex flex-col gap-1 px-5 pt-6">
              {liensNavigation.map((lien, i) => (
                <m.li
                  key={lien.vers}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                >
                  <NavLink
                    to={lien.vers}
                    className="block border-b border-encre/10 py-4 font-titre text-2xl font-semibold aria-[current=page]:text-colline"
                  >
                    {lien.libelle}
                  </NavLink>
                </m.li>
              ))}
            </ul>
            <m.div
              className="px-5 pt-8"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              <Link
                to="/rejoindre"
                className="flex min-h-14 items-center justify-center rounded-full bg-projecteur text-lg font-semibold text-encre"
              >
                Nous rejoindre
              </Link>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
