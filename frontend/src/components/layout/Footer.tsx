import { MapPin } from "lucide-react";
import { Link } from "react-router";

import { Logo } from "../ui/Logo";
import { liensNavigation } from "./navigation";

const liensParticiper = [
  { vers: "/rejoindre?choix=benevole", libelle: "Devenir bénévole" },
  { vers: "/rejoindre?choix=slameur", libelle: "Monter sur scène" },
  { vers: "/rejoindre?choix=atelier", libelle: "Ateliers d'écriture" },
  { vers: "/evenements", libelle: "Prochains événements" },
];

export function Footer() {
  return (
    <footer className="bg-encre text-creme">
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:px-8 md:pt-24">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo clair />
            <p className="mt-6 max-w-sm font-titre text-2xl leading-snug text-creme/90">
              « Chaque jeune porte en lui un talent. Notre mission est de le révéler pour que Lélouma rayonne. »
            </p>
            <p className="mt-6 flex items-center gap-2 text-sm text-creme/60">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Préfecture de Lélouma, Guinée
            </p>
          </div>

          <nav className="md:col-span-3 md:col-start-7" aria-label="Plan du site">
            <h2 className="mb-4 text-sm font-semibold tracking-[0.18em] text-projecteur uppercase">Le site</h2>
            <ul className="space-y-3">
              {liensNavigation.map((lien) => (
                <li key={lien.vers}>
                  <Link to={lien.vers} className="lien-anime text-creme/75 transition-colors hover:text-creme">
                    {lien.libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="md:col-span-3" aria-label="Participer">
            <h2 className="mb-4 text-sm font-semibold tracking-[0.18em] text-projecteur uppercase">Participer</h2>
            <ul className="space-y-3">
              {liensParticiper.map((lien) => (
                <li key={lien.libelle}>
                  <Link to={lien.vers} className="lien-anime text-creme/75 transition-colors hover:text-creme">
                    {lien.libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-creme/10 pt-8 text-sm text-creme/50 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Lelou Slam · Structure de bénévolat communautaire</p>
          <p>Bénévolat · Solidarité · Engagement · Créativité</p>
        </div>
      </div>
    </footer>
  );
}
