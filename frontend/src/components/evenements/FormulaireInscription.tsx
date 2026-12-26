import { Check, Clock, Ear, Mic } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState, type FormEvent } from "react";

import { useInscriptionEvenement } from "../../api/hooks";
import type { EvenementDetail, ReponseInscription, RoleInscription } from "../../api/types";
import { lireErreurs, verifierAge, verifierTelephone, type ErreursFormulaire } from "../../lib/erreurs";
import { AlerteFormulaire, BoutonEnvoi, ChampTexte, ChampZone, PiegeARobots } from "../ui/Champs";

const roles: { valeur: RoleInscription; libelle: string; icone: typeof Mic }[] = [
  { valeur: "spectateur", libelle: "Je viens écouter", icone: Ear },
  { valeur: "slameur", libelle: "Je monte sur scène", icone: Mic },
];

export function FormulaireInscription({ evenement }: { evenement: EvenementDetail }) {
  const inscription = useInscriptionEvenement(evenement.slug);
  const [role, setRole] = useState<RoleInscription>("spectateur");
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [age, setAge] = useState("");
  const [sousPrefecture, setSousPrefecture] = useState("");
  const [message, setMessage] = useState("");
  const [piege, setPiege] = useState("");
  const [erreurs, setErreurs] = useState<ErreursFormulaire>({ champs: {} });
  const [resultat, setResultat] = useState<ReponseInscription | null>(null);

  const complet = evenement.places_restantes === 0;

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    const champs: Record<string, string> = {};
    if (nom.trim().length < 2) champs.nom = "Indique ton nom complet.";
    const erreurTel = verifierTelephone(telephone);
    if (erreurTel) champs.telephone = erreurTel;
    const erreurAge = verifierAge(age);
    if (erreurAge) champs.age = erreurAge;
    setErreurs({ champs });
    if (Object.keys(champs).length) return;

    inscription.mutate(
      {
        nom: nom.trim(),
        telephone,
        role,
        age: age ? Number(age) : null,
        sous_prefecture: sousPrefecture.trim(),
        message: message.trim(),
        site_web: piege,
      },
      { onSuccess: setResultat, onError: (erreur) => setErreurs(lireErreurs(erreur)) },
    );
  };

  const effacer = (champ: string) =>
    erreurs.champs[champ] && setErreurs((e) => ({ ...e, champs: { ...e.champs, [champ]: "" } }));

  return (
    <AnimatePresence mode="wait">
      {resultat ? (
        <m.div
          key="confirmation"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          role="status"
          className={`rounded-3xl p-7 text-center ${resultat.statut === "attente" ? "bg-amber-50 ring-1 ring-amber-200" : "bg-encre text-creme"}`}
        >
          <m.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              resultat.statut === "attente" ? "bg-amber-200 text-amber-900" : "bg-projecteur text-encre"
            }`}
          >
            {resultat.statut === "attente" ? <Clock className="h-8 w-8" aria-hidden="true" /> : <Check className="h-8 w-8" strokeWidth={3} aria-hidden="true" />}
          </m.span>
          {resultat.statut === "attente" ? (
            <>
              <h3 className="mt-5 text-2xl font-bold">Tu es sur liste d'attente</h3>
              <p className="mt-3 text-encre-doux">
                L'événement est complet. Si une place se libère, l'équipe te prévient sur WhatsApp.
              </p>
            </>
          ) : (
            <>
              <h3 className="mt-5 text-2xl font-bold">C'est noté, {resultat.nom.split(" ")[0]} !</h3>
              <p className="mt-3 text-creme/70">
                Ta place est réservée. {resultat.role === "slameur" ? "Prépare ton texte, la scène t'attend !" : "On a hâte de te voir."}
              </p>
            </>
          )}
        </m.div>
      ) : (
        <m.form key="formulaire" exit={{ opacity: 0 }} onSubmit={envoyer} noValidate className="relative space-y-5">
          {complet && (
            <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <strong>Complet.</strong> Tu peux t'inscrire sur la liste d'attente : on te prévient si une place se libère.
            </p>
          )}
          <AlerteFormulaire message={erreurs.general} />

          <fieldset>
            <legend className="mb-3 text-sm font-semibold">Je participe en tant que…</legend>
            <div className="grid grid-cols-2 gap-2">
              {roles.map(({ valeur, libelle, icone: Icone }) => (
                <label
                  key={valeur}
                  className={`flex min-h-14 cursor-pointer items-center gap-2 rounded-2xl border-2 px-3 text-sm font-semibold transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-colline/40 ${
                    role === valeur ? "border-colline bg-colline-clair/60" : "border-encre/10 hover:border-encre/25"
                  }`}
                >
                  <input type="radio" name="role" value={valeur} checked={role === valeur} onChange={() => setRole(valeur)} className="sr-only" />
                  <Icone className={`h-5 w-5 shrink-0 ${role === valeur ? "text-colline" : "text-encre-doux"}`} aria-hidden="true" />
                  {libelle}
                </label>
              ))}
            </div>
          </fieldset>

          <ChampTexte
            etiquette="Nom complet"
            autoComplete="name"
            value={nom}
            onChange={(e) => {
              setNom(e.target.value);
              effacer("nom");
            }}
            erreur={erreurs.champs.nom}
          />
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
            erreur={erreurs.champs.telephone}
            placeholder="620 00 00 00"
          />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
            <ChampTexte
              etiquette="Âge"
              type="number"
              inputMode="numeric"
              facultatif
              value={age}
              onChange={(e) => {
                setAge(e.target.value);
                effacer("age");
              }}
              erreur={erreurs.champs.age}
            />
            <ChampTexte etiquette="Sous-préfecture" facultatif value={sousPrefecture} onChange={(e) => setSousPrefecture(e.target.value)} />
          </div>
          {role === "slameur" && (
            <ChampZone
              etiquette="Ton texte en quelques mots"
              facultatif
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Le thème de ton slam, sa durée…"
              maxLength={500}
            />
          )}
          <PiegeARobots valeur={piege} onChange={setPiege} />
          <BoutonEnvoi enCours={inscription.isPending}>{complet ? "Rejoindre la liste d'attente" : "Réserver ma place"}</BoutonEnvoi>
          <p className="text-xs text-encre-doux">Ton numéro sert uniquement à te recontacter pour cet événement.</p>
        </m.form>
      )}
    </AnimatePresence>
  );
}
