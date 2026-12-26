import { Outlet, ScrollRestoration } from "react-router";

import { useSuiviPages } from "../../hooks/useSuiviPages";
import { BandeauAnnonce } from "./BandeauAnnonce";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

/** Structure commune à toutes les pages. */
export function Layout() {
  useSuiviPages();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenu"
        className="sr-only z-[60] rounded-full bg-encre px-4 py-2 text-creme focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Aller au contenu
      </a>
      <BandeauAnnonce />
      <Navbar />
      <main id="contenu" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
