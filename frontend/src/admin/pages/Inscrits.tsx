import { ArrowLeft, CalendarCheck, CalendarDays, Check, ChevronRight, Copy, Download, MapPin, Mic, Users } from "lucide-react";
import { m } from "motion/react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { BoutonVoirPlus, EtatErreur, EtatVide } from "../../components/commun/Listes";
import { useTitrePage } from "../../hooks/useTitrePage";
import { decouperDate } from "../../lib/dates";
import { IconeWhatsapp, lienWhatsapp, PastilleInscrit, statutsInscrit } from "../composants/Statuts";
import { BoutonAction, Carte, EnTeteAdmin, Pastille, Segment, Squelette, ilYA } from "../composants/Ui";
import { apiAdmin } from "../auth";
import { telechargerExport, useComptesInscrits, useEvenementAdmin, useEvenementsAdmin, useInscrits, useModifierInscrit } from "../hooks";
import type { Inscrit, StatutInscrit } from "../types";

/* ── Liste des événements ─────────────────────────────── */

export function ListeEvenementsAdmin() {
  useTitrePage("Inscrits aux événements");
  const [periode, setPeriode] = useState<"a_venir" | "passes">("a_venir");
  const evenements = useEvenementsAdmin(periode);

  return (
    <>
      <EnTeteAdmin titre="Inscrits aux événements" description="Choisis un événement pour voir qui vient, gérer la liste d'attente et exporter la liste." />
      <div className="mb-6">
        <Segment
          etiquette="Période"
          valeur={periode}
          onChange={setPeriode}
          options={[
            { valeur: "a_venir", libelle: "À venir" },
            { valeur: "passes", libelle: "Passés" },
          ]}
        />
      </div>

      {evenements.isError ? (
        <EtatErreur onReessayer={() => evenements.refetch()} />
      ) : !evenements.data ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Squelette key={i} className="h-28" />
          ))}
        </div>
      ) : evenements.data.length === 0 ? (
        <EtatVide icone={CalendarDays} titre={periode === "a_venir" ? "Aucun événement à venir" : "Aucun événement passé"} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {evenements.data.map((e, i) => {
            const d = decouperDate(e.date_debut);
            return (
              <m.li key={e.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.04 }}>
                <Link
                  to={`/admin/inscrits/${e.slug}`}
                  className="group flex h-full items-center gap-4 rounded-3xl bg-white p-4 ring-1 ring-encre/8 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-colline-clair text-colline">
                    <span className="font-titre text-2xl leading-none font-bold">{d.jour}</span>
                    <span className="text-xs font-semibold uppercase">{d.mois}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{e.titre}</span>
                    <span className="mt-0.5 block truncate text-sm text-encre-doux">
                      {e.type_libelle} · {d.heure}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {e.places_restantes !== null && (
                        <Pastille icone={Users} libelle={e.places_restantes > 0 ? `${e.places_restantes} places libres` : "Complet"} ton={e.places_restantes > 0 ? "vert" : "jaune"} />
                      )}
                      {!e.est_passe && !e.inscription_possible && <Pastille icone={CalendarCheck} libelle="Inscriptions fermées" ton="gris" />}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-encre-doux transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </m.li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ── Inscrits d'un événement ──────────────────────────── */

function LigneInscrit({ inscrit, slug, titreEvenement, index }: { inscrit: Inscrit; slug: string; titreEvenement: string; index: number }) {
  const modifier = useModifierInscrit(slug);
  return (
    <m.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 10) * 0.03 }}
      className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-encre/8 sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{inscrit.nom}</span>
          <PastilleInscrit statut={inscrit.statut} />
          {inscrit.role === "slameur" && <Pastille icone={Mic} libelle="Slameur" ton="vert-plein" />}
        </p>
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-encre-doux">
          <span className="tabular-nums">{inscrit.telephone}</span>
          {inscrit.age && <span>{inscrit.age} ans</span>}
          {inscrit.sous_prefecture && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {inscrit.sous_prefecture}
            </span>
          )}
          <span>{ilYA(inscrit.created_at)}</span>
        </p>
        {inscrit.message && <p className="mt-2 rounded-xl bg-creme/70 px-3 py-2 text-sm">« {inscrit.message} »</p>}
      </div>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`statut-${inscrit.id}`}>
          Statut de {inscrit.nom}
        </label>
        <select
          id={`statut-${inscrit.id}`}
          value={inscrit.statut}
          disabled={modifier.isPending}
          onChange={(e) => modifier.mutate({ id: inscrit.id, statut: e.target.value as StatutInscrit })}
          className="min-h-11 flex-1 rounded-full border border-encre/15 bg-white px-4 text-sm hover:border-encre/30 focus:border-colline focus:ring-2 focus:ring-colline/20 focus:outline-none disabled:opacity-60 sm:flex-none"
        >
          {(Object.keys(statutsInscrit) as StatutInscrit[]).map((s) => (
            <option key={s} value={s}>
              {statutsInscrit[s].libelle}
            </option>
          ))}
        </select>
        <a
          href={lienWhatsapp(inscrit.lien_whatsapp, inscrit.nom, `Merci pour ton inscription à « ${titreEvenement} ».`)}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-colline-clair text-colline transition-transform hover:scale-105"
          aria-label={`Écrire à ${inscrit.nom} sur WhatsApp`}
        >
          <IconeWhatsapp className="h-5 w-5" />
        </a>
      </div>
      {modifier.isError && (
        <p role="alert" className="text-sm text-red-700">
          Changement refusé. Réessaie.
        </p>
      )}
    </m.li>
  );
}

export function InscritsEvenement() {
  const { slug } = useParams();
  const evenement = useEvenementAdmin(slug);
  useTitrePage(evenement.data ? `Inscrits · ${evenement.data.titre}` : "Inscrits");
  const [statut, setStatut] = useState<StatutInscrit | "">("");
  const comptes = useComptesInscrits(slug);
  const liste = useInscrits(slug, statut || undefined);
  const inscrits = liste.data?.pages.flatMap((p) => p.results) ?? [];
  const [exportEnCours, setExportEnCours] = useState(false);
  const [copie, setCopie] = useState(false);

  const total = comptes.data ? comptes.data.confirmee + comptes.data.attente + comptes.data.annulee : undefined;
  const e = evenement.data;

  async function exporter() {
    setExportEnCours(true);
    try {
      await telechargerExport(`/evenements/${slug}/inscrits/export/`, {}, `inscrits-${slug}.csv`);
    } finally {
      setExportEnCours(false);
    }
  }

  /** Numéros des confirmés, un par ligne : pratique pour créer un groupe WhatsApp. */
  async function copierNumeros() {
    const numeros: string[] = [];
    let page = 1;
    for (;;) {
      const { donnees } = await apiAdmin.get<{ next: string | null; results: Inscrit[] }>(`/evenements/${slug}/inscrits/`, { statut: "confirmee", taille: 100, page });
      numeros.push(...donnees.results.map((i) => i.telephone));
      if (!donnees.next) break;
      page += 1;
    }
    await navigator.clipboard.writeText(numeros.join("\n"));
    setCopie(true);
    setTimeout(() => setCopie(false), 2500);
  }

  return (
    <>
      <Link to="/admin/inscrits" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-encre-doux hover:text-encre">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tous les événements
      </Link>

      {evenement.isError ? (
        <EtatErreur onReessayer={() => evenement.refetch()} />
      ) : (
        <>
          <EnTeteAdmin
            titre={e?.titre ?? "…"}
            description={e ? `${decouperDate(e.date_debut).complete} à ${decouperDate(e.date_debut).heure} · ${e.lieu}` : undefined}
            actions={
              <>
                <BoutonAction icone={copie ? Check : Copy} onClick={copierNumeros} disabled={!comptes.data?.confirmee}>
                  {copie ? "Numéros copiés" : "Copier les numéros"}
                </BoutonAction>
                <BoutonAction icone={Download} onClick={exporter} enCours={exportEnCours} disabled={!total}>
                  Exporter pour Excel
                </BoutonAction>
              </>
            }
          />

          {e && e.places_max !== null && comptes.data && (
            <Carte className="mb-6">
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="font-semibold">Remplissage</span>
                <span className="tabular-nums">
                  <strong>{comptes.data.confirmee}</strong> / {e.places_max} places
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-encre/6">
                <m.div
                  className="h-full w-full rounded-full bg-colline"
                  style={{ transformOrigin: "left" }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.min(1, comptes.data.confirmee / Math.max(1, e.places_max)) }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              {comptes.data.attente > 0 && (
                <p className="mt-2 text-sm text-encre-doux">
                  {comptes.data.attente} personne{comptes.data.attente > 1 ? "s" : ""} en liste d'attente. Si quelqu'un annule, passe une personne en « Confirmée ».
                </p>
              )}
            </Carte>
          )}

          <div className="mb-5">
            <Segment
              etiquette="Filtrer les inscrits"
              valeur={statut}
              onChange={setStatut}
              options={[
                { valeur: "", libelle: "Tous", compte: total },
                ...(Object.keys(statutsInscrit) as StatutInscrit[]).map((s) => ({ valeur: s, libelle: statutsInscrit[s].pluriel, compte: comptes.data?.[s] })),
              ]}
            />
          </div>

          {liste.isError ? (
            <EtatErreur onReessayer={() => liste.refetch()} />
          ) : liste.isPending ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <Squelette key={i} className="h-20" />
              ))}
            </div>
          ) : inscrits.length === 0 ? (
            <EtatVide icone={Users} titre="Personne pour l'instant" texte={statut ? "Aucun inscrit avec ce statut." : "Partage l'événement sur WhatsApp pour lancer les inscriptions."} />
          ) : (
            <ul className="space-y-2">
              {inscrits.map((inscrit, i) => (
                <LigneInscrit key={inscrit.id} inscrit={inscrit} slug={slug!} titreEvenement={e?.titre ?? ""} index={i} />
              ))}
            </ul>
          )}
          <BoutonVoirPlus visible={Boolean(liste.hasNextPage)} enCours={liste.isFetchingNextPage} onClick={() => liste.fetchNextPage()} libelle="Voir plus d'inscrits" />
        </>
      )}
    </>
  );
}
