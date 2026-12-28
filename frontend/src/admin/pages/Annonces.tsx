import { CalendarClock, EyeOff, Megaphone, Pin } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";

import { ChampRecherche, EtatErreur, useValeurDifferee } from "../../components/commun/Listes";
import { AlerteFormulaire, ChampTexte, ChampZone } from "../../components/ui/Champs";
import { useTitrePage } from "../../hooks/useTitrePage";
import { dateCourte } from "../../lib/dates";
import { urlMedia } from "../../lib/media";
import { EnTeteEdition, GardeModifications, useEdition } from "../composants/Edition";
import { BarreEnregistrement, Bloc, BoutonSupprimer, ChampDateHeure, ChampImage, Interrupteur, versFormData } from "../composants/Formulaire";
import { LienNouveau, LigneContenu, PageListe } from "../composants/Listes";
import { Pastille, Segment, Squelette } from "../composants/Ui";
import { useContenu, useEnregistrerContenu, useListeContenus, useSupprimerContenu } from "../hooks";
import type { AnnonceAdmin } from "../types";

/* ── Liste ────────────────────────────────────────────── */

export function ListeAnnonces() {
  useTitrePage("Annonces");
  const [filtre, setFiltre] = useState<"" | "true" | "false">("");
  const [recherche, setRecherche] = useState("");
  const search = useValeurDifferee(recherche);
  const requete = useListeContenus<AnnonceAdmin>("annonces", { est_publiee: filtre || undefined, search });

  return (
    <PageListe
      titre="Annonces"
      description="Une annonce épinglée s'affiche dans le bandeau en haut de toutes les pages du site."
      action={<LienNouveau vers="/admin/annonces/nouvelle">Nouvelle annonce</LienNouveau>}
      filtres={
        <>
          <Segment
            etiquette="Filtrer les annonces"
            valeur={filtre}
            onChange={setFiltre}
            options={[
              { valeur: "", libelle: "Toutes" },
              { valeur: "true", libelle: "Publiées" },
              { valeur: "false", libelle: "Brouillons" },
            ]}
          />
          <ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Chercher une annonce" />
        </>
      }
      requete={requete}
      singulier="annonce"
      pluriel="annonces"
      vide={{ icone: Megaphone, titre: "Aucune annonce", texte: "Annonce un casting, un atelier ou un résultat de compétition." }}
      rendu={(a) => (
        <LigneContenu
          vers={`/admin/annonces/${a.slug}`}
          image={a.image}
          icone={Megaphone}
          titre={a.titre}
          details={`Publiée le ${dateCourte(a.date_publication)}${a.auteur_nom ? ` · ${a.auteur_nom}` : ""}`}
          pastilles={
            <>
              {a.est_epinglee && <Pastille icone={Pin} libelle="Épinglée" ton="jaune" />}
              {!a.est_publiee && <Pastille icone={EyeOff} libelle="Brouillon" ton="gris" />}
              {a.est_publiee && !a.est_active && <Pastille icone={CalendarClock} libelle={new Date(a.date_publication) > new Date() ? "Programmée" : "Expirée"} ton="gris" />}
            </>
          }
        />
      )}
    />
  );
}

/* ── Création et modification ─────────────────────────── */

type ValeursAnnonce = {
  titre: string;
  contenu: string;
  lien: string;
  est_epinglee: boolean;
  est_publiee: boolean;
  date_publication: string | null;
  date_expiration: string | null;
};

const versValeurs = (a: AnnonceAdmin): ValeursAnnonce => ({
  titre: a.titre,
  contenu: a.contenu,
  lien: a.lien,
  est_epinglee: a.est_epinglee,
  est_publiee: a.est_publiee,
  date_publication: a.date_publication,
  date_expiration: a.date_expiration,
});

const vide: ValeursAnnonce = { titre: "", contenu: "", lien: "", est_epinglee: false, est_publiee: true, date_publication: null, date_expiration: null };

export function EditionAnnonce() {
  const { slug } = useParams();
  const nouvelle = !slug;
  const navigate = useNavigate();
  const charge = useContenu<AnnonceAdmin>("annonces", slug);
  const enregistrer = useEnregistrerContenu<AnnonceAdmin>("annonces");
  const supprimer = useSupprimerContenu("annonces");
  const e = useEdition<ValeursAnnonce>(nouvelle ? vide : charge.data ? versValeurs(charge.data) : null);
  useTitrePage(nouvelle ? "Nouvelle annonce" : (charge.data?.titre ?? "Annonce"));

  if (!nouvelle && charge.isError) return <EtatErreur onReessayer={() => charge.refetch()} />;
  if (!e.valeurs) return <Squelette className="h-96" />;
  const v = e.valeurs;

  const envoyer = (ev: React.FormEvent) => {
    ev.preventDefault();
    const donnees = versFormData({ ...v, date_publication: v.date_publication ?? undefined }, e.images); // vide = maintenant (création) ou inchangée
    enregistrer.mutate(
      { slug, donnees },
      {
        onSuccess: (a) => {
          e.valider(versValeurs(a));
          if (nouvelle) setTimeout(() => navigate(`/admin/annonces/${a.slug}`, { replace: true, state: { cree: true } }));
        },
        onError: e.echec,
      },
    );
  };

  return (
    <form onSubmit={envoyer} noValidate>
      <GardeModifications actif={e.modifie && !enregistrer.isPending} />
      <EnTeteEdition
        retour="/admin/annonces"
        libelleRetour="Toutes les annonces"
        titre={nouvelle ? "Nouvelle annonce" : v.titre || "Annonce"}
        lienPublic={!nouvelle && v.est_publiee ? "/annonces" : undefined}
        actions={
          !nouvelle && (
            <BoutonSupprimer
              libelle="Supprimer"
              enCours={supprimer.isPending}
              onConfirmer={() => supprimer.mutate(slug!, { onSuccess: () => setTimeout(() => navigate("/admin/annonces", { replace: true })) })}
            />
          )
        }
      />
      <div className="mb-5">
        <AlerteFormulaire message={e.erreurs.general} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          <Bloc titre="Contenu">
            <ChampTexte etiquette="Titre" value={v.titre} onChange={(x) => e.changer("titre", x.target.value)} erreur={e.erreurs.champs.titre} maxLength={150} />
            <ChampZone etiquette="Texte de l'annonce" rows={6} value={v.contenu} onChange={(x) => e.changer("contenu", x.target.value)} erreur={e.erreurs.champs.contenu} />
            <ChampTexte
              etiquette="Lien"
              facultatif
              type="url"
              inputMode="url"
              placeholder="https://…"
              aide="Bouton « En savoir plus » : formulaire, page Facebook…"
              value={v.lien}
              onChange={(x) => e.changer("lien", x.target.value)}
              erreur={e.erreurs.champs.lien}
            />
          </Bloc>
          <ChampImage
            etiquette="Image"
            actuelle={urlMedia(charge.data?.image)}
            valeur={e.images.image ?? {}}
            onChange={(x) => e.changerImage("image", x)}
            erreur={e.erreurs.champs.image}
          />
        </div>

        <div className="space-y-5">
          <Bloc titre="Publication">
            <Interrupteur etiquette="Publiée" aide="Sinon, reste en brouillon." valeur={v.est_publiee} onChange={(x) => e.changer("est_publiee", x)} />
            <Interrupteur etiquette="Épinglée" aide="Affichée dans le bandeau en haut du site." valeur={v.est_epinglee} onChange={(x) => e.changer("est_epinglee", x)} />
            <ChampDateHeure
              etiquette="Date de publication"
              facultatif={nouvelle}
              aide={nouvelle ? "Vide : tout de suite. Une date future programme l'annonce." : undefined}
              valeur={v.date_publication}
              onChange={(x) => e.changer("date_publication", x)}
              erreur={e.erreurs.champs.date_publication}
            />
            <ChampDateHeure
              etiquette="Fin d'affichage"
              facultatif
              aide="L'annonce disparaît du site après cette date."
              valeur={v.date_expiration}
              onChange={(x) => e.changer("date_expiration", x)}
              erreur={e.erreurs.champs.date_expiration}
            />
          </Bloc>
        </div>
      </div>

      <BarreEnregistrement enCours={enregistrer.isPending} modifie={e.modifie || nouvelle} enregistre={e.enregistre} libelle={nouvelle ? "Créer l'annonce" : "Enregistrer"} />
    </form>
  );
}
