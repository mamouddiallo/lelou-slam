import { ExternalLink, LogOut } from "lucide-react";
import { m } from "motion/react";
import { useEffect } from "react";
import { Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";

import { LogoSymbole } from "../../components/ui/Logo";
import { FournisseurAuth, useAuth } from "../auth";
import { useTableauDeBord } from "../hooks";
import { ongletsMobile, sectionsAdmin, type LienAdmin } from "../navigation";

/** Espace admin : protégé par la connexion, sans le suivi des visites du site public. */
export default function EspaceAdmin() {
  return (
    <FournisseurAuth>
      <Outlet />
    </FournisseurAuth>
  );
}

function Badge({ valeur }: { valeur?: number }) {
  if (!valeur) return null;
  return (
    <span
      className="ml-auto min-w-6 rounded-full bg-projecteur px-1.5 py-0.5 text-center text-xs font-bold text-encre tabular-nums"
      aria-label={`${valeur} à traiter`}
    >
      {valeur > 99 ? "99+" : valeur}
    </span>
  );
}

export function MiseEnPageAdmin() {
  const { connecte, moi, chargement, seDeconnecter } = useAuth();
  const emplacement = useLocation();
  const { data: tableau } = useTableauDeBord(connecte && moi !== null); // badges du menu

  useEffect(() => {
    document.documentElement.classList.add("espace-admin");
    return () => document.documentElement.classList.remove("espace-admin");
  }, []);

  if (!connecte) {
    const suite = emplacement.pathname + emplacement.search;
    return <Navigate to={`/admin/connexion${suite !== "/admin" ? `?suite=${encodeURIComponent(suite)}` : ""}`} replace />;
  }
  if (chargement || !moi) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-creme" role="status">
        <LogoSymbole className="h-14 w-14 animate-pulse" />
        <span className="sr-only">Chargement de l'espace admin…</span>
      </div>
    );
  }

  const visible = (l: LienAdmin) => !l.adminSeulement || moi.est_administrateur;
  const badge = (l: LienAdmin) => (l.badge && tableau && (l.badge !== "articles_a_relire" || moi.est_administrateur) ? tableau[l.badge] : undefined);

  return (
    <div className="min-h-dvh bg-creme lg:pl-72">
      {/* ── Menu latéral (ordinateur) ── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col bg-encre px-5 py-6 text-creme lg:flex">
        <NavLink to="/admin" className="flex items-center gap-3 px-2">
          <LogoSymbole className="h-10 w-10" clair />
          <span>
            <span className="block font-titre text-lg leading-tight font-bold">Lelou Slam</span>
            <span className="block text-xs text-creme/60">Espace équipe</span>
          </span>
        </NavLink>

        <nav aria-label="Espace admin" className="mt-8 flex flex-col gap-6 overflow-y-auto">
          {sectionsAdmin.map((section) => (
            <div key={section.titre}>
              <p className="mb-2 px-4 text-xs font-semibold tracking-wider text-creme/40 uppercase">{section.titre}</p>
              <div className="flex flex-col gap-1">
                {section.liens.filter(visible).map((l) => (
                  <NavLink
                    key={l.vers}
                    to={l.vers}
                    end={l.vers === "/admin"}
                    className={({ isActive }) =>
                      `group flex min-h-11 items-center gap-3 rounded-2xl px-4 text-sm font-medium transition-colors duration-200 ${
                        isActive ? "bg-creme/12 text-creme" : "text-creme/65 hover:bg-creme/6 hover:text-creme"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <l.icone className={`h-5 w-5 ${isActive ? "text-projecteur" : ""}`} aria-hidden="true" />
                        {l.libelle}
                        <Badge valeur={badge(l)} />
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto space-y-1 border-t border-creme/10 pt-5">
          <div className="px-4 pb-3">
            <p className="truncate font-semibold">{moi.nom_affiche}</p>
            <p className="text-xs text-creme/55">{moi.role_libelle}</p>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-2xl px-4 text-sm text-creme/65 hover:bg-creme/6 hover:text-creme">
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> Voir le site
          </a>
          <button type="button" onClick={seDeconnecter} className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-sm text-creme/65 hover:bg-creme/6 hover:text-creme">
            <LogOut className="h-4 w-4" aria-hidden="true" /> Se déconnecter
          </button>
        </div>
      </aside>

      {/* ── Barre du haut (téléphone et tablette) ── */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-encre/8 bg-creme/85 px-4 backdrop-blur-md lg:hidden">
        <LogoSymbole className="h-9 w-9" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">{moi.nom_affiche}</p>
          <p className="text-xs text-encre-doux">{moi.role_libelle}</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="ml-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-encre/5" aria-label="Voir le site">
          <ExternalLink className="h-5 w-5" />
        </a>
        <button type="button" onClick={seDeconnecter} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-encre/5" aria-label="Se déconnecter">
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      <m.main
        key={emplacement.pathname}
        id="contenu"
        className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <Outlet />
      </m.main>

      {/* ── Barre d'onglets en bas (téléphone) ── */}
      <nav
        aria-label="Espace admin"
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-encre/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        style={{ gridTemplateColumns: `repeat(${ongletsMobile.length}, minmax(0, 1fr))` }}
      >
        {ongletsMobile.map((l) => {
          const actif = l.actifSur ? l.actifSur.some((c) => emplacement.pathname.startsWith(c)) : undefined;
          return (
            <NavLink
              key={l.vers}
              to={l.vers}
              end={l.vers === "/admin"}
              className={({ isActive }) =>
                `relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${(actif ?? isActive) ? "text-colline" : "text-encre-doux"}`
              }
            >
              {({ isActive }) => (
                <>
                  {(actif ?? isActive) && <span className="absolute top-0 h-0.5 w-10 rounded-full bg-colline" aria-hidden="true" />}
                  <span className="relative">
                    <l.icone className="h-5 w-5" aria-hidden="true" />
                    {badge(l) ? (
                      <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-projecteur px-1 text-center text-[10px] leading-4 font-bold text-encre">
                        {badge(l)! > 9 ? "9+" : badge(l)}
                      </span>
                    ) : null}
                  </span>
                  {l.court}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
      <ScrollRestoration />
    </div>
  );
}
