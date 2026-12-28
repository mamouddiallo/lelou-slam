import { CalendarDays, Camera, EyeOff, ImagePlus, Trash2, Users } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { ChampRecherche, EtatErreur, useValeurDifferee } from "../../components/commun/Listes";
import { AlerteFormulaire, ChampTexte, ChampZone } from "../../components/ui/Champs";
import { useTitrePage } from "../../hooks/useTitrePage";
import { decouperDate } from "../../lib/dates";
import { urlMedia } from "../../lib/media";
import type { TypeEvenement } from "../../api/types";
import { EnTeteEdition, GardeModifications, useEdition } from "../composants/Edition";
import { BarreEnregistrement, Bloc, BoutonSupprimer, ChampDateHeure, ChampImage, ChampListe, compresserImage, Interrupteur, versFormData } from "../composants/Formulaire";
import { LienNouveau, LigneContenu, PageListe } from "../composants/Listes";
import { Pastille, Segment, Squelette } from "../composants/Ui";
import { useAjouterPhotos, useContenu, useEnregistrerContenu, useListeContenus, useSupprimerContenu, useSupprimerPhoto } from "../hooks";
import type { EvenementAdmin, EvenementListeAdmin } from "../types";

const types: { valeur: TypeEvenement; libelle: string }[] = [
  { valeur: "scene_ouverte", libelle: "Scène ouverte" },
  { valeur: "atelier", libelle: "Atelier d'écriture" },
  { valeur: "competition", libelle: "Compétition" },
  { valeur: "intervention", libelle: "Intervention scolaire" },
  { valeur: "autre", libelle: "Autre" },
];

/* ── Liste ────────────────────────────────────────────── */

export function ListeEvenements() {
  useTitrePage("Événements");
  const [periode, setPeriode] = useState<"a_venir" | "passes" | "">("a_venir");
  const [recherche, setRecherche] = useState("");
  const search = useValeurDifferee(recherche);
  const requete = useListeContenus<EvenementListeAdmin>("evenements", { periode: periode || undefined, search });

  return (
    <PageListe
      titre="Événements"
      description="Crée l'événement pour ouvrir les inscriptions. Après, ajoute le retour et les photos."
      action={<LienNouveau vers="/admin/evenements/nouveau">Nouvel événement</LienNouveau>}
      filtres={
        <>
          <Segment
            etiquette="Période"
            valeur={periode}
            onChange={setPeriode}
            options={[
              { valeur: "a_venir", libelle: "À venir" },
              { valeur: "passes", libelle: "Passés" },
              { valeur: "", libelle: "Tous" },
            ]}
          />
          <ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Chercher un événement" />
        </>
      }
      requete={requete}
      singulier="événement"
      pluriel="événements"
      vide={{ icone: CalendarDays, titre: "Aucun événement ici", texte: "Programme la prochaine scène ouverte !" }}
      rendu={(ev) => {
        const d = decouperDate(ev.date_debut);
        return (
          <LigneContenu
            vers={`/admin/evenements/${ev.slug}`}
            image={ev.image_couverture}
            icone={CalendarDays}
            titre={ev.titre}
            details={`${d.jour} ${d.mois} à ${d.heure} · ${ev.type_libelle} · ${ev.lieu}`}
            pastilles={
              <>
                {!ev.est_publie && <Pastille icone={EyeOff} libelle="Non publié" ton="gris" />}
                {ev.est_passe && ev.nombre_photos === 0 && <Pastille icone={Camera} libelle="Photos à ajouter" ton="jaune" />}
                {ev.est_passe && ev.nombre_photos > 0 && <Pastille icone={Camera} libelle={`${ev.nombre_photos} photos`} ton="vert" />}
              </>
            }
          />
        );
      }}
    />
  );
}

/* ── Photos du retour ─────────────────────────────────── */

function GestionPhotos({ evenement }: { evenement: EvenementAdmin }) {
  const ajouter = useAjouterPhotos(evenement.slug);
  const supprimer = useSupprimerPhoto(evenement.slug);
  const [legende, setLegende] = useState("");
  const [preparation, setPreparation] = useState(0);
  const [aSupprimer, setASupprimer] = useState<number | null>(null);

  async function choisir(liste: FileList | null) {
    if (!liste?.length) return;
    const fichiers = Array.from(liste);
    setPreparation(fichiers.length);
    const compresses = await Promise.all(fichiers.map((f) => compresserImage(f)));
    setPreparation(0);
    ajouter.mutate({ fichiers: compresses, legende }, { onSuccess: () => setLegende("") });
  }

  const enCours = preparation > 0 || ajouter.isPending;

  return (
    <Bloc titre={`Photos (${evenement.photos.length})`} description="Elles forment la galerie du retour d'événement. Les photos sont réduites avant l'envoi pour économiser les données.">
      <ChampTexte etiquette="Légende des prochaines photos" facultatif placeholder="Ex. Les finalistes sur scène" value={legende} onChange={(e) => setLegende(e.target.value)} />
      <label
        className={`flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-encre/15 p-4 text-center text-sm transition-colors hover:border-colline ${enCours ? "pointer-events-none opacity-70" : ""}`}
      >
        {enCours ? (
          <>
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-colline/25 border-t-colline" aria-hidden="true" />
            <span role="status">{preparation ? `Préparation de ${preparation} photo${preparation > 1 ? "s" : ""}…` : "Envoi des photos…"}</span>
          </>
        ) : (
          <>
            <ImagePlus className="h-8 w-8 text-colline" aria-hidden="true" />
            <span className="font-semibold">Ajouter des photos</span>
            <span className="text-encre-doux">Tu peux en choisir plusieurs à la fois</span>
          </>
        )}
        <input type="file" accept="image/*" multiple className="sr-only" aria-label="Ajouter des photos" onChange={(e) => (choisir(e.target.files), (e.target.value = ""))} />
      </label>
      {ajouter.isError && (
        <p role="alert" className="text-sm text-red-700">
          L'envoi a échoué. Vérifie ta connexion et réessaie.
        </p>
      )}
      {evenement.photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <AnimatePresence initial={false}>
            {evenement.photos.map((p) => (
              <m.li key={p.id} className="group relative aspect-square overflow-hidden rounded-xl bg-encre/5" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                <img src={urlMedia(p.image) ?? ""} alt={p.legende} loading="lazy" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => (aSupprimer === p.id ? supprimer.mutate(p.id, { onSettled: () => setASupprimer(null) }) : setASupprimer(p.id))}
                  className={`absolute top-1.5 right-1.5 flex h-9 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold shadow transition-colors ${aSupprimer === p.id ? "bg-red-700 text-white" : "bg-white/95 text-red-800"}`}
                  aria-label={aSupprimer === p.id ? "Confirmer la suppression de la photo" : `Supprimer la photo${p.legende ? ` « ${p.legende} »` : ""}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {aSupprimer === p.id && "Supprimer ?"}
                </button>
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Bloc>
  );
}

/* ── Création et modification ─────────────────────────── */

type ValeursEvenement = {
  titre: string;
  type: TypeEvenement;
  description: string;
  lieu: string;
  date_debut: string | null;
  date_fin: string | null;
  inscriptions_ouvertes: boolean;
  places_max: string; // texte : vide = sans limite
  date_limite_inscription: string | null;
  compte_rendu: string;
  nombre_participants: string;
  lien_video: string;
  est_publie: boolean;
};

const versValeurs = (ev: EvenementAdmin): ValeursEvenement => ({
  titre: ev.titre,
  type: ev.type,
  description: ev.description,
  lieu: ev.lieu,
  date_debut: ev.date_debut,
  date_fin: ev.date_fin,
  inscriptions_ouvertes: ev.inscriptions_ouvertes,
  places_max: ev.places_max === null ? "" : String(ev.places_max),
  date_limite_inscription: ev.date_limite_inscription,
  compte_rendu: ev.compte_rendu,
  nombre_participants: ev.nombre_participants === null ? "" : String(ev.nombre_participants),
  lien_video: ev.lien_video,
  est_publie: ev.est_publie,
});

const vide: ValeursEvenement = {
  titre: "",
  type: "scene_ouverte",
  description: "",
  lieu: "",
  date_debut: null,
  date_fin: null,
  inscriptions_ouvertes: true,
  places_max: "",
  date_limite_inscription: null,
  compte_rendu: "",
  nombre_participants: "",
  lien_video: "",
  est_publie: true,
};

export function EditionEvenement() {
  const { slug } = useParams();
  const nouveau = !slug;
  const navigate = useNavigate();
  const charge = useContenu<EvenementAdmin>("evenements", slug);
  const enregistrer = useEnregistrerContenu<EvenementAdmin>("evenements");
  const supprimer = useSupprimerContenu("evenements");
  const e = useEdition<ValeursEvenement>(nouveau ? vide : charge.data ? versValeurs(charge.data) : null);
  useTitrePage(nouveau ? "Nouvel événement" : (charge.data?.titre ?? "Événement"));

  if (!nouveau && charge.isError) return <EtatErreur onReessayer={() => charge.refetch()} />;
  if (!e.valeurs) return <Squelette className="h-96" />;
  const v = e.valeurs;
  const passe = Boolean(charge.data?.est_passe);
  const err = e.erreurs.champs;

  const envoyer = (ev: React.FormEvent) => {
    ev.preventDefault();
    enregistrer.mutate(
      { slug, donnees: versFormData(v, e.images) },
      {
        onSuccess: (resultat) => {
          e.valider(versValeurs(resultat));
          if (nouveau) setTimeout(() => navigate(`/admin/evenements/${resultat.slug}`, { replace: true, state: { cree: true } }));
        },
        onError: e.echec,
      },
    );
  };

  const blocApres = !nouveau && (
    <Bloc titre="Après l'événement" description="Le retour s'affiche sur la page de l'événement une fois la date passée.">
      <ChampZone etiquette="Compte rendu" facultatif rows={6} value={v.compte_rendu} onChange={(x) => e.changer("compte_rendu", x.target.value)} erreur={err.compte_rendu} />
      <div className="grid gap-5 sm:grid-cols-2">
        <ChampTexte etiquette="Nombre de participants" facultatif type="number" min={0} inputMode="numeric" value={v.nombre_participants} onChange={(x) => e.changer("nombre_participants", x.target.value)} erreur={err.nombre_participants} />
        <ChampTexte etiquette="Lien de la vidéo" facultatif type="url" inputMode="url" placeholder="https://youtube.com/…" value={v.lien_video} onChange={(x) => e.changer("lien_video", x.target.value)} erreur={err.lien_video} />
      </div>
    </Bloc>
  );

  return (
    <>
      <form onSubmit={envoyer} noValidate>
        <GardeModifications actif={e.modifie && !enregistrer.isPending} />
        <EnTeteEdition
          retour="/admin/evenements"
          libelleRetour="Tous les événements"
          titre={nouveau ? "Nouvel événement" : v.titre || "Événement"}
          surTitre={!nouveau && !v.est_publie ? <Pastille icone={EyeOff} libelle="Non publié" ton="gris" /> : undefined}
          lienPublic={!nouveau && v.est_publie ? `/evenements/${slug}` : undefined}
          actions={
            !nouveau && (
              <>
                <Link to={`/admin/inscrits/${slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-encre/15 bg-white px-5 text-sm font-semibold hover:border-encre/40">
                  <Users className="h-4 w-4" aria-hidden="true" /> Inscrits ({charge.data?.nombre_inscrits ?? 0})
                </Link>
                <BoutonSupprimer
                  libelle="Supprimer"
                  enCours={supprimer.isPending}
                  onConfirmer={() => supprimer.mutate(slug!, { onSuccess: () => setTimeout(() => navigate("/admin/evenements", { replace: true })) })}
                />
              </>
            )
          }
        />
        <div className="mb-5">
          <AlerteFormulaire message={e.erreurs.general} />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-5">
            {passe && blocApres}
            <Bloc titre="Informations">
              <ChampTexte etiquette="Titre" value={v.titre} onChange={(x) => e.changer("titre", x.target.value)} erreur={err.titre} maxLength={150} />
              <ChampListe etiquette="Type" options={types} value={v.type} onChange={(x) => e.changer("type", x.target.value as TypeEvenement)} erreur={err.type} />
              <ChampZone etiquette="Description" rows={6} value={v.description} onChange={(x) => e.changer("description", x.target.value)} erreur={err.description} />
              <ChampTexte etiquette="Lieu" placeholder="Maison des jeunes de Lélouma" value={v.lieu} onChange={(x) => e.changer("lieu", x.target.value)} erreur={err.lieu} />
              <div className="grid gap-5 sm:grid-cols-2">
                <ChampDateHeure etiquette="Début" aide="Heure de Lélouma" valeur={v.date_debut} onChange={(x) => e.changer("date_debut", x)} erreur={err.date_debut} />
                <ChampDateHeure etiquette="Fin" facultatif valeur={v.date_fin} onChange={(x) => e.changer("date_fin", x)} erreur={err.date_fin} />
              </div>
            </Bloc>
            <ChampImage etiquette="Image de couverture" actuelle={urlMedia(charge.data?.image_couverture)} valeur={e.images.image_couverture ?? {}} onChange={(x) => e.changerImage("image_couverture", x)} erreur={err.image_couverture} />
            {!passe && blocApres}
          </div>

          <div className="space-y-5">
            <Bloc titre="Publication">
              <Interrupteur etiquette="Publié" aide="Visible dans l'agenda du site." valeur={v.est_publie} onChange={(x) => e.changer("est_publie", x)} />
            </Bloc>
            <Bloc titre="Inscriptions">
              <Interrupteur etiquette="Inscriptions ouvertes" valeur={v.inscriptions_ouvertes} onChange={(x) => e.changer("inscriptions_ouvertes", x)} />
              <ChampTexte
                etiquette="Nombre de places"
                facultatif
                type="number"
                min={1}
                inputMode="numeric"
                aide="Vide : sans limite. Au-delà, liste d'attente."
                value={v.places_max}
                onChange={(x) => e.changer("places_max", x.target.value)}
                erreur={err.places_max}
              />
              <ChampDateHeure etiquette="Date limite" facultatif valeur={v.date_limite_inscription} onChange={(x) => e.changer("date_limite_inscription", x)} erreur={err.date_limite_inscription} />
            </Bloc>
          </div>
        </div>

        <BarreEnregistrement enCours={enregistrer.isPending} modifie={e.modifie || nouveau} enregistre={e.enregistre} libelle={nouveau ? "Créer l'événement" : "Enregistrer"} />
      </form>

      {!nouveau && charge.data && (
        <div className="mt-8">
          <GestionPhotos evenement={charge.data} />
        </div>
      )}
    </>
  );
}
