import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, FileCheck2, Minus, Ticket, UserPlus, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { Apparition } from "../../components/animations/Apparition";
import { Compteur } from "../../components/animations/Compteur";
import { EtatErreur } from "../../components/commun/Listes";
import { useTitrePage } from "../../hooks/useTitrePage";
import { useAuth } from "../auth";
import { BarresClassement, GraphiqueVisites } from "../composants/Graphiques";
import { Carte, EnTeteAdmin, Segment, Squelette } from "../composants/Ui";
import { useClassement, useTableauDeBord, useVisites } from "../hooks";

const aujourdhui = () =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Conakry", weekday: "long", day: "numeric", month: "long" }).format(new Date());

function Evolution({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-sm text-encre-doux">Pas encore de comparaison</span>;
  const Icone = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  const ton = pct > 0 ? "bg-colline-clair text-colline" : pct < 0 ? "bg-red-50 text-red-800" : "bg-encre/8 text-encre-doux";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold ${ton}`}>
      <Icone className="h-4 w-4" aria-hidden="true" />
      {pct > 0 ? "+" : ""}
      {pct.toLocaleString("fr-FR")} %<span className="sr-only"> par rapport aux 30 jours précédents</span>
    </span>
  );
}

function TuileAction({ vers, icone: Icone, valeur, libelle, accent = false }: { vers: string; icone: LucideIcon; valeur: number; libelle: string; accent?: boolean }) {
  return (
    <Link
      to={vers}
      className={`group flex items-center gap-4 rounded-3xl p-5 ring-1 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
        accent && valeur > 0 ? "bg-projecteur ring-projecteur" : "bg-white ring-encre/8"
      }`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${accent && valeur > 0 ? "bg-encre/10" : "bg-colline-clair text-colline"}`}>
        <Icone className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-titre text-3xl leading-none font-bold tabular-nums">{valeur}</span>
        <span className="mt-1 block text-sm text-encre-doux">{libelle}</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

export default function TableauDeBord() {
  useTitrePage("Tableau de bord");
  const { moi } = useAuth();
  const tableau = useTableauDeBord();
  const [regroupement, setRegroupement] = useState<"jour" | "mois">("jour");
  const [jours, setJours] = useState<"7" | "30" | "90">("30");
  const visites = useVisites(regroupement, 30);
  const pages = useClassement("pages", Number(jours));
  const sources = useClassement("sources", Number(jours));
  const appareils = useClassement("appareils", Number(jours));

  const prenom = moi?.first_name || moi?.nom_affiche;
  const t = tableau.data;

  return (
    <>
      <EnTeteAdmin titre={`Bonjour ${prenom} 👋`} description={`Voici ce qui se passe sur le site, ce ${aujourdhui()}.`} />

      {tableau.isError ? (
        <EtatErreur onReessayer={() => tableau.refetch()} />
      ) : (
        <>
          {/* ── Visites ── */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { libelle: "Visiteurs aujourd'hui", valeur: t?.aujourd_hui.visiteurs, pages: t?.aujourd_hui.pages_vues },
              { libelle: "Visiteurs sur 7 jours", valeur: t?.sept_jours.visiteurs, pages: t?.sept_jours.pages_vues },
              { libelle: "Visiteurs sur 30 jours", valeur: t?.trente_jours.visiteurs, pages: t?.trente_jours.pages_vues, evolution: true },
            ].map((tuile, i) => (
              <Apparition key={tuile.libelle} delai={i * 0.06}>
                <Carte className="h-full">
                  <p className="text-sm text-encre-doux">{tuile.libelle}</p>
                  {t ? (
                    <>
                      <p className="mt-2 font-titre text-5xl leading-none font-bold">
                        <Compteur valeur={tuile.valeur ?? 0} duree={1.1} />
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-encre-doux">
                        <span className="tabular-nums">{(tuile.pages ?? 0).toLocaleString("fr-FR")} pages vues</span>
                        {tuile.evolution && <Evolution pct={t.evolution_visiteurs_pct} />}
                      </div>
                    </>
                  ) : (
                    <Squelette className="mt-3 h-16 w-32" />
                  )}
                </Carte>
              </Apparition>
            ))}
          </div>

          {/* ── À faire ── */}
          <h2 className="mt-10 mb-4 font-titre text-xl font-bold">À faire</h2>
          {t ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <TuileAction vers="/admin/adhesions?statut=nouvelle" icone={UserPlus} valeur={t.adhesions_a_traiter} libelle="adhésions à traiter" accent />
              {moi?.est_administrateur && (
                <TuileAction vers="/admin/relecture" icone={FileCheck2} valeur={t.articles_a_relire} libelle="articles à relire" accent />
              )}
              <TuileAction vers="/admin/inscrits" icone={CalendarDays} valeur={t.prochains_evenements} libelle="événements à venir" />
              <TuileAction vers="/admin/inscrits" icone={Ticket} valeur={t.inscriptions_7_jours} libelle="inscriptions cette semaine" />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Squelette key={i} className="h-24" />
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Courbe ── */}
      <Carte className="mt-10">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-titre text-xl font-bold">Fréquentation</h2>
          <Segment
            etiquette="Période de la courbe"
            valeur={regroupement}
            onChange={setRegroupement}
            options={[
              { valeur: "jour", libelle: "Par jour (30 j)" },
              { valeur: "mois", libelle: "Par mois (12 mois)" },
            ]}
          />
        </div>
        {visites.data ? (
          <GraphiqueVisites points={visites.data} regroupement={regroupement} />
        ) : visites.isError ? (
          <EtatErreur onReessayer={() => visites.refetch()} />
        ) : (
          <Squelette className="h-[300px] w-full" />
        )}
      </Carte>

      {/* ── Classements ── */}
      <div className="mt-10 mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-titre text-xl font-bold">D'où viennent les visiteurs ?</h2>
        <Segment
          etiquette="Période des classements"
          valeur={jours}
          onChange={setJours}
          options={[
            { valeur: "7", libelle: "7 jours" },
            { valeur: "30", libelle: "30 jours" },
            { valeur: "90", libelle: "90 jours" },
          ]}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          { titre: "Pages les plus vues", requete: pages },
          { titre: "Sources", requete: sources },
          { titre: "Appareils", requete: appareils, pourcentage: true },
        ].map(({ titre, requete, pourcentage }) => (
          <Carte key={titre}>
            <h3 className="mb-4 font-semibold">{titre}</h3>
            {requete.data ? (
              <BarresClassement lignes={requete.data} enPourcentage={pourcentage} />
            ) : (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <Squelette key={i} className="h-8" />
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-encre-doux">Visiteurs uniques{pourcentage ? ", en part du total" : ""}</p>
          </Carte>
        ))}
      </div>
    </>
  );
}
