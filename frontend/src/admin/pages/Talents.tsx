import { EyeOff, FileText, Mic, Music, ShieldAlert, Star, Trash2, Video } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";

import { ChampRecherche, EtatErreur, useValeurDifferee } from "../../components/commun/Listes";
import { AlerteFormulaire, ChampTexte, ChampZone } from "../../components/ui/Champs";
import { useTitrePage } from "../../hooks/useTitrePage";
import { lireErreurs, type ErreursFormulaire } from "../../lib/erreurs";
import { urlMedia } from "../../lib/media";
import type { Extrait, TypeExtrait } from "../../api/types";
import { EnTeteEdition, GardeModifications, useEdition } from "../composants/Edition";
import { BarreEnregistrement, Bloc, BoutonSupprimer, ChampImage, Interrupteur, versFormData } from "../composants/Formulaire";
import { LienNouveau, LigneContenu, PageListe } from "../composants/Listes";
import { Pastille, Segment, Squelette } from "../composants/Ui";
import { useAjouterExtrait, useContenu, useEnregistrerContenu, useListeContenus, useSupprimerContenu, useSupprimerExtrait } from "../hooks";
import type { TalentAdmin, TalentListeAdmin } from "../types";

/* ── Liste ────────────────────────────────────────────── */

export function ListeTalents() {
  useTitrePage("Talents");
  const [recherche, setRecherche] = useState("");
  const search = useValeurDifferee(recherche);
  const requete = useListeContenus<TalentListeAdmin>("talents", { search });

  return (
    <PageListe
      titre="Talents"
      description="Une fiche n'apparaît sur le site qu'avec l'accord du slameur (ou de ses parents s'il est mineur)."
      action={<LienNouveau vers="/admin/talents/nouveau">Nouveau talent</LienNouveau>}
      filtres={<ChampRecherche valeur={recherche} onChange={setRecherche} etiquette="Chercher un talent" />}
      requete={requete}
      singulier="talent"
      pluriel="talents"
      vide={{ icone: Mic, titre: "Aucun talent", texte: "Ajoute la fiche d'un slameur de Lelou Slam." }}
      rendu={(t) => (
        <LigneContenu
          vers={`/admin/talents/${t.slug}`}
          image={t.photo}
          ronde
          icone={Mic}
          titre={t.nom_scene}
          details={[t.sous_prefecture, `${t.nombre_extraits} extrait${t.nombre_extraits > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}
          pastilles={
            <>
              {!t.accord_publication && <Pastille icone={ShieldAlert} libelle="Accord manquant" ton="rouge" />}
              {t.accord_publication && !t.est_publie && <Pastille icone={EyeOff} libelle="Non publié" ton="gris" />}
              {t.est_mis_en_avant && <Pastille icone={Star} libelle="Sur l'accueil" ton="jaune" />}
            </>
          }
        />
      )}
    />
  );
}

/* ── Extraits : audio, vidéo, texte ───────────────────── */

const icones: Record<TypeExtrait, typeof Music> = { audio: Music, video: Video, texte: FileText };
const AUDIO_MAX = 10 * 1024 * 1024;

function AjoutExtrait({ slug }: { slug: string }) {
  const ajouter = useAjouterExtrait(slug);
  const [type, setType] = useState<TypeExtrait>("audio");
  const [titre, setTitre] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [lien, setLien] = useState("");
  const [texte, setTexte] = useState("");
  const [erreurs, setErreurs] = useState<ErreursFormulaire>({ champs: {} });
  const [ajoute, setAjoute] = useState(false);

  function envoyer(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (type === "audio" && fichier && fichier.size > AUDIO_MAX) {
      setErreurs({ champs: { fichier_audio: `Fichier trop lourd (${(fichier.size / 1048576).toFixed(1)} Mo). Maximum : 10 Mo.` } });
      return;
    }
    const donnees = new FormData();
    donnees.append("type", type);
    donnees.append("titre", titre);
    if (type === "audio" && fichier) donnees.append("fichier_audio", fichier);
    if (type === "video") donnees.append("lien_video", lien);
    if (type === "texte") donnees.append("texte", texte);
    ajouter.mutate(donnees, {
      onSuccess: () => {
        setTitre("");
        setFichier(null);
        setLien("");
        setTexte("");
        setErreurs({ champs: {} });
        setAjoute(true);
        setTimeout(() => setAjoute(false), 2500);
      },
      onError: (err) => setErreurs(lireErreurs(err)),
    });
  }

  return (
    <form onSubmit={envoyer} noValidate className="space-y-4 rounded-2xl bg-creme/70 p-4">
      <p className="text-sm font-semibold">Ajouter un extrait</p>
      <Segment
        etiquette="Type d'extrait"
        valeur={type}
        onChange={(t) => (setType(t), setErreurs({ champs: {} }))}
        options={[
          { valeur: "audio", libelle: "Son" },
          { valeur: "video", libelle: "Vidéo" },
          { valeur: "texte", libelle: "Texte" },
        ]}
      />
      <AlerteFormulaire message={erreurs.general} />
      <ChampTexte etiquette="Titre" value={titre} onChange={(e) => setTitre(e.target.value)} erreur={erreurs.champs.titre} maxLength={150} />
      {type === "audio" && (
        <div>
          <label className="mb-2 block text-sm font-semibold" htmlFor="extrait-audio">
            Fichier audio
          </label>
          <input
            id="extrait-audio"
            type="file"
            accept=".mp3,.m4a,.ogg,.wav,audio/*"
            onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
            className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-white file:px-4 file:font-semibold file:text-encre"
            aria-describedby="extrait-audio-message"
          />
          <p id="extrait-audio-message" className={`mt-2 text-sm ${erreurs.champs.fichier_audio ? "text-red-700" : "text-encre-doux"}`} role={erreurs.champs.fichier_audio ? "alert" : undefined}>
            {erreurs.champs.fichier_audio ?? "MP3, M4A, OGG ou WAV, 10 Mo maximum. Un enregistrement fait au téléphone convient."}
          </p>
        </div>
      )}
      {type === "video" && (
        <ChampTexte etiquette="Lien de la vidéo" type="url" inputMode="url" placeholder="https://youtube.com/watch?v=…" aide="YouTube ou Facebook." value={lien} onChange={(e) => setLien(e.target.value)} erreur={erreurs.champs.lien_video} />
      )}
      {type === "texte" && <ChampZone etiquette="Texte" rows={8} value={texte} onChange={(e) => setTexte(e.target.value)} erreur={erreurs.champs.texte} />}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={ajouter.isPending}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-encre px-5 text-sm font-semibold text-creme disabled:opacity-60"
        >
          {ajouter.isPending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-creme/30 border-t-creme" aria-hidden="true" />}
          {ajouter.isPending ? "Envoi…" : "Ajouter l'extrait"}
        </button>
        {ajoute && (
          <m.span className="text-sm text-colline" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            Extrait ajouté
          </m.span>
        )}
      </div>
    </form>
  );
}

function GestionExtraits({ talent }: { talent: TalentAdmin }) {
  const supprimer = useSupprimerExtrait(talent.slug);
  const [aSupprimer, setASupprimer] = useState<number | null>(null);

  return (
    <Bloc titre={`Extraits (${talent.extraits.length})`} description="Ses textes, enregistrements et vidéos, affichés sur sa fiche.">
      {talent.extraits.length > 0 && (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {talent.extraits.map((x: Extrait) => {
              const Icone = icones[x.type];
              return (
                <m.li key={x.id} className="flex items-center gap-3 rounded-2xl bg-creme/70 p-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-colline">
                    <Icone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{x.titre}</span>
                    <span className="text-sm text-encre-doux">{x.type_libelle}</span>
                  </span>
                  {x.type === "audio" && x.fichier_audio && <audio controls preload="none" src={urlMedia(x.fichier_audio) ?? undefined} className="hidden h-9 max-w-52 sm:block" />}
                  <button
                    type="button"
                    onClick={() => (aSupprimer === x.id ? supprimer.mutate(x.id, { onSettled: () => setASupprimer(null) }) : setASupprimer(x.id))}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold ${aSupprimer === x.id ? "bg-red-700 text-white" : "text-red-800 hover:bg-red-50"}`}
                    aria-label={aSupprimer === x.id ? `Confirmer la suppression de « ${x.titre} »` : `Supprimer l'extrait « ${x.titre} »`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {aSupprimer === x.id && "Supprimer ?"}
                  </button>
                </m.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      <AjoutExtrait slug={talent.slug} />
    </Bloc>
  );
}

/* ── Fiche talent ─────────────────────────────────────── */

type ValeursTalent = {
  nom_scene: string;
  nom_complet: string;
  sous_prefecture: string;
  citation: string;
  bio: string;
  lien_facebook: string;
  lien_instagram: string;
  lien_youtube: string;
  lien_tiktok: string;
  accord_publication: boolean;
  est_publie: boolean;
  est_mis_en_avant: boolean;
  ordre: string;
};

const versValeurs = (t: TalentAdmin): ValeursTalent => ({
  nom_scene: t.nom_scene,
  nom_complet: t.nom_complet,
  sous_prefecture: t.sous_prefecture,
  citation: t.citation,
  bio: t.bio,
  lien_facebook: t.lien_facebook,
  lien_instagram: t.lien_instagram,
  lien_youtube: t.lien_youtube,
  lien_tiktok: t.lien_tiktok,
  accord_publication: t.accord_publication,
  est_publie: t.est_publie,
  est_mis_en_avant: t.est_mis_en_avant,
  ordre: String(t.ordre),
});

const vide: ValeursTalent = {
  nom_scene: "",
  nom_complet: "",
  sous_prefecture: "",
  citation: "",
  bio: "",
  lien_facebook: "",
  lien_instagram: "",
  lien_youtube: "",
  lien_tiktok: "",
  accord_publication: false,
  est_publie: false,
  est_mis_en_avant: false,
  ordre: "0",
};

export function EditionTalent() {
  const { slug } = useParams();
  const nouveau = !slug;
  const navigate = useNavigate();
  const charge = useContenu<TalentAdmin>("talents", slug);
  const enregistrer = useEnregistrerContenu<TalentAdmin>("talents");
  const supprimer = useSupprimerContenu("talents");
  const e = useEdition<ValeursTalent>(nouveau ? vide : charge.data ? versValeurs(charge.data) : null);
  useTitrePage(nouveau ? "Nouveau talent" : (charge.data?.nom_scene ?? "Talent"));

  if (!nouveau && charge.isError) return <EtatErreur onReessayer={() => charge.refetch()} />;
  if (!e.valeurs) return <Squelette className="h-96" />;
  const v = e.valeurs;
  const err = e.erreurs.champs;

  const envoyer = (ev: FormEvent) => {
    ev.preventDefault();
    enregistrer.mutate(
      { slug, donnees: versFormData(v, e.images) },
      {
        onSuccess: (t) => {
          e.valider(versValeurs(t));
          if (nouveau) setTimeout(() => navigate(`/admin/talents/${t.slug}`, { replace: true, state: { cree: true } }));
        },
        onError: e.echec,
      },
    );
  };

  // Retirer l'accord retire aussi la publication (règle du serveur)
  const changerAccord = (accord: boolean) => {
    e.changer("accord_publication", accord);
    if (!accord) e.changer("est_publie", false);
  };

  return (
    <>
      <form onSubmit={envoyer} noValidate>
        <GardeModifications actif={e.modifie && !enregistrer.isPending} />
        <EnTeteEdition
          retour="/admin/talents"
          libelleRetour="Tous les talents"
          titre={nouveau ? "Nouveau talent" : v.nom_scene || "Talent"}
          lienPublic={!nouveau && charge.data?.est_publie ? `/talents/${slug}` : undefined}
          actions={
            !nouveau && (
              <BoutonSupprimer
                libelle="Supprimer"
                enCours={supprimer.isPending}
                onConfirmer={() => supprimer.mutate(slug!, { onSuccess: () => setTimeout(() => navigate("/admin/talents", { replace: true })) })}
              />
            )
          }
        />
        <div className="mb-5">
          <AlerteFormulaire message={e.erreurs.general} />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-5">
            <Bloc titre="Identité">
              <div className="grid gap-5 sm:grid-cols-2">
                <ChampTexte etiquette="Nom de scène" value={v.nom_scene} onChange={(x) => e.changer("nom_scene", x.target.value)} erreur={err.nom_scene} maxLength={80} />
                <ChampTexte etiquette="Nom complet" facultatif aide="Jamais affiché sur le site." value={v.nom_complet} onChange={(x) => e.changer("nom_complet", x.target.value)} erreur={err.nom_complet} />
              </div>
              <ChampTexte etiquette="Sous-préfecture" facultatif placeholder="Ex. Diountou" value={v.sous_prefecture} onChange={(x) => e.changer("sous_prefecture", x.target.value)} erreur={err.sous_prefecture} />
              <ChampTexte etiquette="Citation" facultatif aide="Une phrase à lui ou à elle, affichée sur sa carte." value={v.citation} onChange={(x) => e.changer("citation", x.target.value)} erreur={err.citation} />
              <ChampZone etiquette="Biographie" facultatif rows={6} value={v.bio} onChange={(x) => e.changer("bio", x.target.value)} erreur={err.bio} />
            </Bloc>
            <Bloc titre="Réseaux sociaux">
              <div className="grid gap-5 sm:grid-cols-2">
                {(["lien_facebook", "lien_instagram", "lien_youtube", "lien_tiktok"] as const).map((cle) => (
                  <ChampTexte
                    key={cle}
                    etiquette={{ lien_facebook: "Facebook", lien_instagram: "Instagram", lien_youtube: "YouTube", lien_tiktok: "TikTok" }[cle]}
                    facultatif
                    type="url"
                    inputMode="url"
                    placeholder="https://…"
                    value={v[cle]}
                    onChange={(x) => e.changer(cle, x.target.value)}
                    erreur={err[cle]}
                  />
                ))}
              </div>
            </Bloc>
          </div>

          <div className="space-y-5">
            <ChampImage etiquette="Photo" format="aspect-square" actuelle={urlMedia(charge.data?.photo)} valeur={e.images.photo ?? {}} onChange={(x) => e.changerImage("photo", x)} erreur={err.photo} />
            <Bloc titre="Publication">
              <Interrupteur etiquette="Accord de publication" aide="Le talent (ou ses parents) a accepté d'apparaître sur le site." valeur={v.accord_publication} onChange={changerAccord} />
              <Interrupteur
                etiquette="Publié"
                aide={v.accord_publication ? "Visible dans la page Talents." : "Impossible sans l'accord."}
                valeur={v.est_publie}
                desactive={!v.accord_publication}
                onChange={(x) => e.changer("est_publie", x)}
                erreur={err.est_publie}
              />
              <Interrupteur etiquette="Sur l'accueil" aide="Mis en avant sur la page d'accueil." valeur={v.est_mis_en_avant} onChange={(x) => e.changer("est_mis_en_avant", x)} />
              <ChampTexte etiquette="Ordre d'affichage" type="number" min={0} inputMode="numeric" aide="Les plus petits nombres en premier." value={v.ordre} onChange={(x) => e.changer("ordre", x.target.value)} erreur={err.ordre} />
            </Bloc>
          </div>
        </div>

        <BarreEnregistrement enCours={enregistrer.isPending} modifie={e.modifie || nouveau} enregistre={e.enregistre} libelle={nouveau ? "Créer la fiche" : "Enregistrer"} />
      </form>

      {!nouveau && charge.data && (
        <div className="mt-8">
          <GestionExtraits talent={charge.data} />
        </div>
      )}
      {nouveau && <p className="mt-6 text-sm text-encre-doux">Tu pourras ajouter ses extraits (son, vidéo, texte) après avoir créé la fiche.</p>}
    </>
  );
}

