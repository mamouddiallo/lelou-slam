import { ArrowRight, FileCheck2 } from "lucide-react";
import { m } from "motion/react";
import { Link } from "react-router";

import { useTitrePage } from "../../hooks/useTitrePage";
import { useAuth } from "../auth";
import { EnTeteAdmin } from "../composants/Ui";
import { useTableauDeBord } from "../hooks";
import { sectionsAdmin } from "../navigation";

/** Sur téléphone : l'onglet « Contenus » regroupe tout ce qui se publie sur le site. */
export default function Contenus() {
  useTitrePage("Contenus du site");
  const { moi } = useAuth();
  const { data: tableau } = useTableauDeBord();
  const contenus = sectionsAdmin[1].liens;

  return (
    <>
      <EnTeteAdmin titre="Contenus du site" description="Tout ce que les visiteurs voient : annonces, agenda, articles et talents." />
      {moi?.est_administrateur && Boolean(tableau?.articles_a_relire) && (
        <Link to="/admin/relecture" className="mb-4 flex items-center gap-4 rounded-3xl bg-projecteur p-5 transition-transform hover:-translate-y-0.5">
          <FileCheck2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span className="flex-1 font-semibold">
            {tableau!.articles_a_relire} article{tableau!.articles_a_relire > 1 ? "s" : ""} à relire
          </span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {contenus.map((c, i) => (
          <m.li key={c.vers} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }}>
            <Link to={c.vers} className="group flex h-full items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-encre/8 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-colline-clair text-colline">
                <c.icone className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-titre text-lg font-bold">{c.libelle}</span>
                <span className="block text-sm text-encre-doux">{c.description}</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </m.li>
        ))}
      </ul>
    </>
  );
}
