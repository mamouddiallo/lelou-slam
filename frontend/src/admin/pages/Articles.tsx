import { Check, Clock, FilePen, Lock, PenLine, Send, Star } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { ChampRecherche, EtatErreur, useValeurDifferee } from "../../components/commun/Listes";
import { AlerteFormulaire, ChampTexte, ChampZone } from "../../components/ui/Champs";
import { useTitrePage } from "../../hooks/useTitrePage";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";
import { useAuth } from "../auth";
import { EnTeteEdition, GardeModifications, useEdition } from "../composants/Edition";
import { BarreEnregistrement, Bloc, BoutonSupprimer, ChampImage, ChampListe, Interrupteur, versFormData } from "../composants/Formulaire";
import { LienNouveau, LigneContenu, PageListe } from "../composants/Listes";
import { BoutonAction, Pastille, Segment, Squelette, ilYA } from "../composants/Ui";
import { useCategoriesAdmin, useContenu, useDeciderArticle, useEnregistrerContenu, useListeContenus, useSoumettreArticle, useSupprimerContenu, type ArticleAdmin } from "../hooks";
import type { ArticleEdition, StatutArticle } from "../types";

const pastillesStatut: Record<StatutArticle, { libelle: string; icone: typeof Check; ton: "gris" | "jaune" | "vert-plein" }> = {
  brouillon: { libelle: "Brouillon", icone: FilePen, ton: "gris" },
  relecture: { libelle: "En relecture", icone: Clock, ton: "jaune" },
  publie: { libelle: "Publié", icone: Check, ton: "vert-plein" },
};

function PastilleArticle({ statut }: { statut: StatutArticle }) {
  const p = pastillesStatut[statut];
  return <Pastille icone={p.icone} libelle={p.libelle} ton={p.ton} />;
}

/* ── Liste ────────────────────────────────────────────── */

export function ListeArticles() {
  useTitrePage("Articles");
  const { moi } = useAuth();
  const [statut, setStatut] = useState<StatutArticle | "">("");
  const [recherche, setRecherche] = useState("");
  const search = useValeurDifferee(recherche);
  const requete = useListeContenus<ArticleAdmin>("articles", { statut: statut || undefined, search, ordering: "-created_at" });

  return (
    <PageListe
      titre="Articles"
      description={
        moi?.est_administrateur
          ? "Écris un article, ou modifie ceux de l'équipe. Tu peux publier directement."
          : "Écris ton article, puis envoie-le en relecture : un administrateur le publiera."
      }
      action={<LienNouveau vers="/admin/articles/nouveau">Écrire un article</LienNouveau>}
      filtres={
        <>
          <Segment
            etiquette="Filtrer par statut"
            valeur={statut}
            onChange={setStatut}
            options={[
              { valeur: "", libelle: "Tous" },
              { valeur: "brouillon", libelle: "Brouillons" },
              { valeur: "relecture", libelle: "En relecture" },
              { valeur: "publie", libelle: "Publiés" },
            ]}
          />
          <ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Chercher un article" />
        </>
      }
      requete={requete}
      singulier="article"
      pluriel="articles"
      vide={{ icone: PenLine, titre: "Aucun article ici", texte: "Raconte la dernière scène ouverte, fais le portrait d'un slameur…" }}
      rendu={(a) => (
        <LigneContenu
          vers={`/admin/articles/${a.slug}`}
          image={a.image_couverture}
          icone={PenLine}
          titre={a.titre}
          details={[a.auteur_nom && `Par ${a.auteur_nom}`, a.categorie?.nom, a.date_publication ? `publié le ${dateCourte(a.date_publication)}` : null].filter(Boolean).join(" · ")}
          pastilles={
            <>
              <PastilleArticle statut={a.statut} />
              {a.est_mis_en_avant && <Pastille icone={Star} libelle="À la une" ton="jaune" />}
            </>
          }
        />
      )}
    />
  );
}

/* ── Éditeur ──────────────────────────────────────────── */

type ValeursArticle = { titre: string; chapo: string; contenu: string; categorie_id: string; est_mis_en_avant: boolean };

const versValeurs = (a: ArticleEdition): ValeursArticle => ({
  titre: a.titre,
  chapo: a.chapo,
  contenu: a.contenu,
  categorie_id: a.categorie ? String(a.categorie.id) : "",
  est_mis_en_avant: a.est_mis_en_avant,
});

const vide: ValeursArticle = { titre: "", chapo: "", contenu: "", categorie_id: "", est_mis_en_avant: false };

export function EditionArticle() {
  const { slug } = useParams();
  const nouveau = !slug;
  const navigate = useNavigate();
  const { moi } = useAuth();
  const admin = Boolean(moi?.est_administrateur);
  const charge = useContenu<ArticleEdition>("articles", slug);
  const categories = useCategoriesAdmin();
  const enregistrer = useEnregistrerContenu<ArticleEdition>("articles");
  const supprimer = useSupprimerContenu("articles");
  const soumettre = useSoumettreArticle();
  const decider = useDeciderArticle();
  const e = useEdition<ValeursArticle>(nouveau ? vide : charge.data ? versValeurs(charge.data) : null);
  useTitrePage(nouveau ? "Nouvel article" : (charge.data?.titre ?? "Article"));

  if (!nouveau && charge.isError) return <EtatErreur onReessayer={() => charge.refetch()} />;
  if (!e.valeurs) return <Squelette className="h-96" />;
  const v = e.valeurs;
  const statut: StatutArticle = charge.data?.statut ?? "brouillon";
  const modifiable = admin || statut !== "publie";
  const err = e.erreurs.champs;
  const mots = v.contenu.trim() ? v.contenu.trim().split(/\s+/).length : 0;

  const envoyer = (ev: React.FormEvent) => {
    ev.preventDefault();
    const { est_mis_en_avant, ...reste } = v;
    enregistrer.mutate(
      { slug, donnees: versFormData({ ...reste, categorie_id: v.categorie_id || null, ...(admin ? { est_mis_en_avant } : {}) }, e.images) },
      {
        onSuccess: (a) => {
          e.valider(versValeurs(a));
          if (nouveau) setTimeout(() => navigate(`/admin/articles/${a.slug}`, { replace: true, state: { cree: true } }));
        },
        onError: e.echec,
      },
    );
  };

  /** Envoyer en relecture (rédacteur) ou publier directement (administrateur). */
  const etapeSuivante = !nouveau && statut === "brouillon" && (
    <div className="flex flex-col gap-3 rounded-3xl bg-colline-clair p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">
        {e.modifie ? "Enregistre d'abord tes modifications." : admin ? "Prêt ? Publie-le, ou garde-le en brouillon." : "Terminé ? Envoie-le à un administrateur pour relecture."}
      </p>
      <div className="flex flex-wrap gap-2">
        {admin && (
          <BoutonAction principal icone={Check} disabled={e.modifie} enCours={decider.isPending} onClick={() => decider.mutate({ slug: slug!, decision: "publier" })}>
            Publier
          </BoutonAction>
        )}
        <BoutonAction principal={!admin} icone={Send} disabled={e.modifie} enCours={soumettre.isPending} onClick={() => soumettre.mutate(slug!)}>
          Envoyer en relecture
        </BoutonAction>
      </div>
    </div>
  );

  return (
    <form onSubmit={envoyer} noValidate>
      <GardeModifications actif={e.modifie && !enregistrer.isPending} />
      <EnTeteEdition
        retour="/admin/articles"
        libelleRetour="Tous les articles"
        titre={nouveau ? "Nouvel article" : v.titre || "Article"}
        surTitre={!nouveau ? <PastilleArticle statut={statut} /> : undefined}
        lienPublic={statut === "publie" ? `/articles/${slug}` : undefined}
        actions={
          !nouveau &&
          modifiable && (
            <BoutonSupprimer
              libelle="Supprimer"
              enCours={supprimer.isPending}
              onConfirmer={() => supprimer.mutate(slug!, { onSuccess: () => setTimeout(() => navigate("/admin/articles", { replace: true })) })}
            />
          )
        }
      />

      <div className="mb-5 space-y-3">
        <AlerteFormulaire message={e.erreurs.general ?? (soumettre.isError || decider.isError ? "L'action a échoué. Réessaie." : undefined)} />
        {etapeSuivante}
        {statut === "relecture" && (
          <div className="flex flex-col gap-3 rounded-3xl bg-projecteur/25 p-5 sm:flex-row sm:items-center sm:justify-between" role="status">
            <p className="text-sm">
              <strong>En attente de relecture</strong> depuis {charge.data && ilYA(charge.data.updated_at)}. {admin ? "" : "Tu peux encore le corriger."}
            </p>
            {admin && (
              <Link to={`/admin/relecture/${slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-encre px-5 text-sm font-semibold text-creme">
                Relire et décider
              </Link>
            )}
          </div>
        )}
        {!modifiable && (
          <div className="flex items-start gap-3 rounded-3xl bg-white p-5 text-sm ring-1 ring-encre/8" role="status">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-colline" aria-hidden="true" />
            Cet article est publié : seul un administrateur peut le modifier.
          </div>
        )}
      </div>

      <fieldset disabled={!modifiable} className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          <Bloc titre="Texte">
            <ChampTexte etiquette="Titre" value={v.titre} onChange={(x) => e.changer("titre", x.target.value)} erreur={err.titre} maxLength={180} />
            <ChampZone
              etiquette="Chapô"
              facultatif
              rows={2}
              aide="Une ou deux phrases qui donnent envie de lire (affichées sur les cartes)."
              value={v.chapo}
              onChange={(x) => e.changer("chapo", x.target.value)}
              erreur={err.chapo}
            />
            <ChampZone
              etiquette="Contenu"
              rows={16}
              aide={`Laisse une ligne vide entre deux paragraphes. ${mots} mot${mots > 1 ? "s" : ""}, environ ${Math.max(1, Math.round(mots / 200))} min de lecture.`}
              value={v.contenu}
              onChange={(x) => e.changer("contenu", x.target.value)}
              erreur={err.contenu}
              className="font-[inherit] leading-relaxed"
            />
          </Bloc>
        </div>
        <div className="space-y-5">
          <Bloc titre="Présentation">
            <ChampListe
              etiquette="Catégorie"
              options={[{ valeur: "", libelle: "Sans catégorie" }, ...(categories.data ?? []).map((c) => ({ valeur: String(c.id), libelle: c.nom }))]}
              value={v.categorie_id}
              onChange={(x) => e.changer("categorie_id", x.target.value)}
              erreur={err.categorie_id}
            />
            {admin && <Interrupteur etiquette="À la une" aide="Affiché en grand sur l'accueil." valeur={v.est_mis_en_avant} onChange={(x) => e.changer("est_mis_en_avant", x)} erreur={err.est_mis_en_avant} />}
          </Bloc>
          <ChampImage etiquette="Image de couverture" actuelle={urlMedia(charge.data?.image_couverture)} valeur={e.images.image_couverture ?? {}} onChange={(x) => e.changerImage("image_couverture", x)} erreur={err.image_couverture} />
        </div>
      </fieldset>

      {modifiable && (
        <BarreEnregistrement enCours={enregistrer.isPending} modifie={e.modifie || nouveau} enregistre={e.enregistre} libelle={nouveau ? "Créer le brouillon" : "Enregistrer"} />
      )}
    </form>
  );
}
