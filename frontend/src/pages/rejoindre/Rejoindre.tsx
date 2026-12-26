import { Bell, Check, HandHeart, Mic, PenLine, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";

import { useAdhesion } from "../../api/hooks";
import type { TypeAdhesion } from "../../api/types";
import { Apparition } from "../../components/animations/Apparition";
import { MotParMot } from "../../components/animations/MotParMot";
import { BoutonMagnetique } from "../../components/ui/BoutonMagnetique";
import {
  AlerteFormulaire,
  BoutonEnvoi,
  CaseACocher,
  ChampTexte,
  ChampZone,
  PiegeARobots,
} from "../../components/ui/Champs";
import { useTitrePage } from "../../hooks/useTitrePage";
import { lireErreurs, verifierAge, verifierTelephone, type ErreursFormulaire } from "../../lib/erreurs";

const choix: { valeur: TypeAdhesion; titre: string; texte: string; icone: LucideIcon }[] = [
  { valeur: "slameur", titre: "Monter sur scène", texte: "Je veux déclamer mes textes aux scènes ouvertes.", icone: Mic },
  { valeur: "atelier", titre: "Suivre un atelier", texte: "Je veux apprendre à écrire et dire un slam.", icone: PenLine },
  { valeur: "benevole", titre: "Devenir bénévole", texte: "Je veux aider à organiser les activités.", icone: HandHeart },
  { valeur: "information", titre: "Être tenu informé", texte: "Je veux être prévenu des prochains événements.", icone: Bell },
];

const etapes = [
  "Tu remplis ce formulaire en 30 secondes.",
  "Un membre de l'équipe te contacte sur WhatsApp.",
  "On te trouve ta place : scène, atelier ou équipe.",
];

const valeursChoix = choix.map((c) => c.valeur) as string[];

export default function Rejoindre() {
  useTitrePage("Nous rejoindre");
  const [parametres] = useSearchParams();
  const choixInitial = parametres.get("choix");

  const [type, setType] = useState<TypeAdhesion>(
    valeursChoix.includes(choixInitial ?? "") ? (choixInitial as TypeAdhesion) : "slameur",
  );
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [age, setAge] = useState("");
  const [sousPrefecture, setSousPrefecture] = useState("");
  const [message, setMessage] = useState("");
  const [accord, setAccord] = useState(false);
  const [piege, setPiege] = useState("");
  const [erreurs, setErreurs] = useState<ErreursFormulaire>({ champs: {} });

  const adhesion = useAdhesion();

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    // Vérification dans le navigateur d'abord : réponse immédiate, sans attendre le réseau
    const champs: Record<string, string> = {};
    if (nom.trim().length < 2) champs.nom = "Indique ton nom complet.";
    const erreurTel = verifierTelephone(telephone);
    if (erreurTel) champs.telephone = erreurTel;
    const erreurAge = verifierAge(age);
    if (erreurAge) champs.age = erreurAge;
    if (!accord) champs.accepte_contact = "Coche cette case pour que l'équipe puisse te répondre.";
    setErreurs({ champs });
    if (Object.keys(champs).length) return;

    adhesion.mutate(
      {
        type,
        nom: nom.trim(),
        telephone,
        age: age ? Number(age) : null,
        sous_prefecture: sousPrefecture.trim(),
        message: message.trim(),
        accepte_contact: accord,
        site_web: piege,
      },
      {
        onError: (erreur) => setErreurs(lireErreurs(erreur)),
        onSuccess: () => window.scrollTo({ top: 0, behavior: "smooth" }),
      },
    );
  };

  const effacer = (champ: string) =>
    erreurs.champs[champ] && setErreurs((e) => ({ ...e, champs: { ...e.champs, [champ]: "" } }));

  return (
    <section className="mx-auto max-w-7xl px-5 pt-10 pb-24 sm:px-8 md:pt-16 md:pb-32">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Colonne de gauche : promesse et déroulé */}
        <div className="lg:col-span-5">
          <p className="mb-4 text-sm font-semibold tracking-[0.18em] text-colline uppercase">Nous rejoindre</p>
          <h1 className="text-5xl leading-[1.05] font-bold md:text-6xl">
            <MotParMot texte="Ta voix mérite une scène." motsForts={["scène"]} />
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-encre-doux">
            Que tu écrives depuis longtemps ou que tu n'aies jamais osé, Lelou Slam t'ouvre ses portes. Pas besoin
            d'expérience : juste l'envie.
          </p>

          <Apparition className="mt-10 rounded-3xl bg-white p-6 ring-1 ring-encre/8 md:p-8">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Sparkles className="h-5 w-5 text-colline" aria-hidden="true" /> Comment ça se passe
            </h2>
            <ol className="mt-5 space-y-4">
              {etapes.map((etape, i) => (
                <li key={etape} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-colline font-titre text-sm font-bold text-creme">
                    {i + 1}
                  </span>
                  <span className="pt-1 text-encre-doux">{etape}</span>
                </li>
              ))}
            </ol>
            <p className="mt-6 flex items-start gap-2 border-t border-encre/10 pt-5 text-sm text-encre-doux">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-colline" aria-hidden="true" />
              Ton numéro sert uniquement à te recontacter. Il n'est jamais publié ni partagé.
            </p>
          </Apparition>
        </div>

        {/* Colonne de droite : le formulaire, ou la confirmation */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {adhesion.isSuccess ? (
              <m.div
                key="merci"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center rounded-[2rem] bg-encre px-6 py-16 text-center text-creme md:px-12 md:py-20"
                role="status"
              >
                <m.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-projecteur text-encre"
                >
                  <Check className="h-10 w-10" strokeWidth={3} aria-hidden="true" />
                </m.span>
                <h2 className="mt-8 text-3xl font-bold md:text-4xl">Bienvenue, {nom.trim().split(" ")[0]} !</h2>
                <p className="mt-4 max-w-md text-lg text-creme/70">
                  Ta demande est bien arrivée. Un membre de l'équipe te contacte très vite sur WhatsApp.
                </p>
                <div className="mt-10 flex flex-wrap justify-center gap-3">
                  <BoutonMagnetique vers="/evenements">Voir les prochains événements</BoutonMagnetique>
                  <BoutonMagnetique vers="/" variante="fantome">
                    Retour à l'accueil
                  </BoutonMagnetique>
                </div>
              </m.div>
            ) : (
              <m.form
                key="formulaire"
                exit={{ opacity: 0, y: -10 }}
                onSubmit={envoyer}
                noValidate
                className="relative space-y-8 rounded-[2rem] bg-white p-6 ring-1 ring-encre/8 sm:p-8 md:p-10"
              >
                <AlerteFormulaire message={erreurs.general} />

                <fieldset>
                  <legend className="mb-4 text-sm font-semibold">Je veux…</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {choix.map(({ valeur, titre, texte, icone: Icone }) => {
                      const actif = type === valeur;
                      return (
                        <label
                          key={valeur}
                          className={`relative flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-colline/40 ${
                            actif ? "border-colline bg-colline-clair/60" : "border-encre/10 hover:border-encre/25"
                          }`}
                        >
                          <input
                            type="radio"
                            name="type"
                            value={valeur}
                            checked={actif}
                            onChange={() => setType(valeur)}
                            className="sr-only"
                          />
                          <Icone className={`mt-0.5 h-5 w-5 shrink-0 ${actif ? "text-colline" : "text-encre-doux"}`} aria-hidden="true" />
                          <span>
                            <span className="block font-semibold">{titre}</span>
                            <span className="mt-0.5 block text-sm text-encre-doux">{texte}</span>
                          </span>
                          {actif && (
                            <m.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-colline text-creme"
                              aria-hidden="true"
                            >
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </m.span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <ChampTexte
                      etiquette="Nom complet"
                      autoComplete="name"
                      value={nom}
                      onChange={(e) => {
                        setNom(e.target.value);
                        effacer("nom");
                      }}
                      erreur={erreurs.champs.nom}
                      placeholder="Ex. Fatoumata Binta Diallo"
                    />
                  </div>
                  <ChampTexte
                    etiquette="Téléphone WhatsApp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={telephone}
                    onChange={(e) => {
                      setTelephone(e.target.value);
                      effacer("telephone");
                    }}
                    onBlur={() => telephone && setErreurs((e) => ({ ...e, champs: { ...e.champs, telephone: verifierTelephone(telephone) ?? "" } }))}
                    erreur={erreurs.champs.telephone}
                    aide="Le +224 est ajouté automatiquement."
                    placeholder="620 00 00 00"
                  />
                  <ChampTexte
                    etiquette="Âge"
                    type="number"
                    inputMode="numeric"
                    min={8}
                    max={99}
                    facultatif
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      effacer("age");
                    }}
                    erreur={erreurs.champs.age}
                  />
                  <div className="sm:col-span-2">
                    <ChampTexte
                      etiquette="Sous-préfecture"
                      facultatif
                      value={sousPrefecture}
                      onChange={(e) => setSousPrefecture(e.target.value)}
                      placeholder="Ex. Diountou"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <ChampZone
                      etiquette="Un mot pour l'équipe"
                      facultatif
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Parle-nous de toi, de tes textes, de tes disponibilités…"
                      maxLength={1000}
                    />
                  </div>
                </div>

                <CaseACocher
                  checked={accord}
                  onChange={(e) => {
                    setAccord(e.target.checked);
                    effacer("accepte_contact");
                  }}
                  erreur={erreurs.champs.accepte_contact}
                >
                  J'accepte d'être contacté par l'équipe Lelou Slam sur WhatsApp ou par téléphone.
                </CaseACocher>

                <PiegeARobots valeur={piege} onChange={setPiege} />

                <BoutonEnvoi enCours={adhesion.isPending}>Envoyer ma demande</BoutonEnvoi>
              </m.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
