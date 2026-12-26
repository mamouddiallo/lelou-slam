import { ChevronRight, Download, MapPin, Phone, UserPlus } from "lucide-react";
import { m } from "motion/react";
import { useCallback, useState } from "react";
import { useSearchParams } from "react-router";

import { ChampRecherche, EtatErreur, EtatVide, useValeurDifferee, BoutonVoirPlus } from "../../components/commun/Listes";
import { ChampZone } from "../../components/ui/Champs";
import { useTitrePage } from "../../hooks/useTitrePage";
import { IconeWhatsapp, lienWhatsapp, PastilleAdhesion, statutsAdhesion } from "../composants/Statuts";
import { BoutonAction, EnTeteAdmin, Segment, Squelette, Tiroir, dateHeure, ilYA } from "../composants/Ui";
import { telechargerExport, useAdhesions, useModifierAdhesion, useStatsAdhesions } from "../hooks";
import type { Adhesion, StatutAdhesion, TypeAdhesion } from "../types";

const types: Record<TypeAdhesion, string> = {
  benevole: "Bénévole",
  slameur: "Slameur",
  atelier: "Ateliers d'écriture",
  information: "Être informé",
};

const messageWhatsapp: Record<TypeAdhesion, string> = {
  benevole: "Merci d'avoir proposé ton aide comme bénévole !",
  slameur: "Merci pour ton envie de monter sur scène !",
  atelier: "Merci pour ton intérêt pour nos ateliers d'écriture !",
  information: "Merci pour ton intérêt pour Lelou Slam !",
};

function FicheAdhesion({ depart }: { depart: Adhesion }) {
  const modifier = useModifierAdhesion();
  // Copie locale : la fiche reste ouverte même si l'adhésion sort du filtre en cours
  const [adhesion, setAdhesion] = useState(depart);
  const [note, setNote] = useState(depart.note_interne);
  const [noteEnregistree, setNoteEnregistree] = useState(false);

  const changerStatut = (statut: StatutAdhesion) => modifier.mutate({ id: adhesion.id, statut }, { onSuccess: setAdhesion });
  const enregistrerNote = () =>
    modifier.mutate(
      { id: adhesion.id, note_interne: note },
      {
        onSuccess: (a) => {
          setAdhesion(a);
          setNoteEnregistree(true);
          setTimeout(() => setNoteEnregistree(false), 2500);
        },
      },
    );

  return (
    <div className="space-y-6">
      <div>
        <p className="font-titre text-xl font-bold">{adhesion.nom}</p>
        <p className="mt-1 text-sm text-encre-doux">
          {adhesion.type_libelle} · reçue le {dateHeure(adhesion.created_at)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <BoutonAction principal icone={IconeWhatsapp} href={lienWhatsapp(adhesion.lien_whatsapp, adhesion.nom, messageWhatsapp[adhesion.type])}>
          WhatsApp
        </BoutonAction>
        <BoutonAction icone={Phone} href={`tel:${adhesion.telephone}`}>
          Appeler
        </BoutonAction>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-encre/8">
        <dt className="text-encre-doux">Téléphone</dt>
        <dd className="text-right font-medium tabular-nums">{adhesion.telephone}</dd>
        <dt className="text-encre-doux">Âge</dt>
        <dd className="text-right font-medium">{adhesion.age ? `${adhesion.age} ans` : "—"}</dd>
        <dt className="text-encre-doux">Sous-préfecture</dt>
        <dd className="text-right font-medium">{adhesion.sous_prefecture || "—"}</dd>
      </dl>

      {adhesion.message && (
        <div>
          <p className="mb-2 text-sm font-semibold">Son message</p>
          <blockquote className="rounded-2xl bg-white p-4 text-sm whitespace-pre-line ring-1 ring-encre/8">{adhesion.message}</blockquote>
        </div>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Où en est-on ?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(statutsAdhesion) as StatutAdhesion[]).map((s) => {
            const actif = adhesion.statut === s;
            const S = statutsAdhesion[s];
            return (
              <button
                key={s}
                type="button"
                aria-pressed={actif}
                onClick={() => changerStatut(s)}
                disabled={modifier.isPending}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl text-sm font-medium transition-colors ${
                  actif ? "bg-encre text-creme" : "bg-white ring-1 ring-encre/10 hover:ring-encre/30"
                }`}
              >
                <S.icone className="h-4 w-4" aria-hidden="true" /> {S.libelle}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <ChampZone
          etiquette="Note interne"
          aide="Visible seulement par l'équipe."
          facultatif
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="mt-3 flex items-center gap-3">
          <BoutonAction onClick={enregistrerNote} enCours={modifier.isPending} disabled={note === adhesion.note_interne}>
            Enregistrer la note
          </BoutonAction>
          {noteEnregistree && (
            <m.span className="text-sm text-colline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="status">
              Note enregistrée
            </m.span>
          )}
        </div>
      </div>
      {modifier.isError && <p role="alert" className="text-sm text-red-700">La modification n'a pas été enregistrée. Réessaie.</p>}
    </div>
  );
}

export default function Adhesions() {
  useTitrePage("Adhésions");
  const [parametres, setParametres] = useSearchParams();
  const statut = (parametres.get("statut") ?? "") as StatutAdhesion | "";
  const type = parametres.get("type") ?? "";
  const [recherche, setRecherche] = useState("");
  const search = useValeurDifferee(recherche);
  const [ouverte, setOuverte] = useState<Adhesion | null>(null);
  const [exportEnCours, setExportEnCours] = useState(false);

  const stats = useStatsAdhesions();
  const liste = useAdhesions({ statut, type, search });
  const adhesions = liste.data?.pages.flatMap((p) => p.results) ?? [];
  const total = liste.data?.pages[0]?.count ?? 0;

  const fermer = useCallback(() => setOuverte(null), []);

  const changer = (cle: string, valeur: string) => {
    const suivants = new URLSearchParams(parametres);
    if (valeur) suivants.set(cle, valeur);
    else suivants.delete(cle);
    setParametres(suivants, { replace: true });
  };

  async function exporter() {
    setExportEnCours(true);
    try {
      await telechargerExport("/adhesions/export/", { statut, type, search }, "adhesions-lelou-slam.csv");
    } finally {
      setExportEnCours(false);
    }
  }

  return (
    <>
      <EnTeteAdmin
        titre="Adhésions"
        description="Les personnes qui ont rempli le formulaire « Rejoindre ». Contacte-les, puis note où vous en êtes."
        actions={
          <BoutonAction icone={Download} onClick={exporter} enCours={exportEnCours}>
            Exporter pour Excel
          </BoutonAction>
        }
      />

      <div className="mb-6 flex flex-col gap-3">
        <Segment
          etiquette="Filtrer par statut"
          valeur={statut}
          onChange={(v) => changer("statut", v)}
          options={[
            { valeur: "", libelle: "Toutes", compte: stats.data?.total },
            ...(Object.keys(statutsAdhesion) as StatutAdhesion[]).map((s) => ({
              valeur: s,
              libelle: statutsAdhesion[s].pluriel,
              compte: stats.data?.par_statut[s],
            })),
          ]}
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Nom, téléphone, lieu…" />
          <select
            value={type}
            onChange={(e) => changer("type", e.target.value)}
            aria-label="Filtrer par choix"
            className="min-h-11 rounded-full border border-encre/15 bg-white px-4 text-sm hover:border-encre/30 focus:border-colline focus:ring-2 focus:ring-colline/20 focus:outline-none"
          >
            <option value="">Tous les choix</option>
            {(Object.keys(types) as TypeAdhesion[]).map((t) => (
              <option key={t} value={t}>
                {types[t]}
                {stats.data ? ` (${stats.data.par_type[t]})` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mb-3 text-sm text-encre-doux" aria-live="polite">
        {liste.isPending ? "Chargement…" : `${total} adhésion${total > 1 ? "s" : ""}`}
      </p>

      {liste.isError ? (
        <EtatErreur onReessayer={() => liste.refetch()} />
      ) : liste.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Squelette key={i} className="h-20" />
          ))}
        </div>
      ) : adhesions.length === 0 ? (
        <EtatVide
          icone={UserPlus}
          titre={statut === "nouvelle" ? "Tout est traité 🎉" : "Aucune adhésion ici"}
          texte={statut || type || search ? "Essaie un autre filtre." : "Les inscriptions du formulaire « Rejoindre » apparaîtront ici."}
        />
      ) : (
        <ul className={`space-y-2 transition-opacity ${liste.isPlaceholderData ? "opacity-60" : ""}`}>
          {adhesions.map((a, i) => (
            <m.li
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i, 10) * 0.03 }}
              className="flex items-center gap-2 rounded-2xl bg-white p-2 pr-3 ring-1 ring-encre/8"
            >
              <button type="button" onClick={() => setOuverte(a)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left hover:bg-creme/60">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{a.nom}</span>
                    <PastilleAdhesion statut={a.statut} />
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-encre-doux">
                    <span>{types[a.type]}</span>
                    {a.sous_prefecture && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {a.sous_prefecture}
                      </span>
                    )}
                    <span>{ilYA(a.created_at)}</span>
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-encre-doux" aria-hidden="true" />
              </button>
              <a
                href={lienWhatsapp(a.lien_whatsapp, a.nom, messageWhatsapp[a.type])}
                target="_blank"
                rel="noreferrer"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-colline-clair text-colline transition-transform hover:scale-105"
                aria-label={`Écrire à ${a.nom} sur WhatsApp`}
              >
                <IconeWhatsapp className="h-5 w-5" />
              </a>
            </m.li>
          ))}
        </ul>
      )}

      <BoutonVoirPlus visible={Boolean(liste.hasNextPage)} enCours={liste.isFetchingNextPage} onClick={() => liste.fetchNextPage()} libelle="Voir plus d'adhésions" />

      <Tiroir ouvert={Boolean(ouverte)} onFermer={fermer} titre="Fiche d'adhésion">
        {ouverte && <FicheAdhesion key={ouverte.id} depart={ouverte} />}
      </Tiroir>
    </>
  );
}
