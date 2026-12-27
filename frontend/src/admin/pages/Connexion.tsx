import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { m } from "motion/react";
import { useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router";

import { AlerteFormulaire, BoutonEnvoi, ChampTexte } from "../../components/ui/Champs";
import { LogoSymbole } from "../../components/ui/Logo";
import { useTitrePage } from "../../hooks/useTitrePage";
import { ErreurApi, useAuth } from "../auth";

export default function Connexion() {
  useTitrePage("Connexion équipe");
  const { connecte, seConnecter } = useAuth();
  const [parametres] = useSearchParams();
  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [visible, setVisible] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string>();

  // N'accepte que les adresses internes de l'admin (pas de redirection vers un autre site)
  const suite = parametres.get("suite") ?? "";
  const destination = suite.startsWith("/admin") && !suite.startsWith("//") ? suite : "/admin";

  if (connecte) return <Navigate to={destination} replace />;

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setErreur(undefined);
    setEnCours(true);
    try {
      await seConnecter(identifiant, motDePasse);
    } catch (err) {
      setErreur(
        err instanceof ErreurApi && err.statut === 401
          ? "Identifiant ou mot de passe incorrect."
          : err instanceof ErreurApi && err.statut === 429
            ? "Trop d'essais. Patiente quelques minutes."
            : "Connexion impossible. Vérifie ta connexion internet.",
      );
      setMotDePasse("");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-creme lg:grid-cols-2">
      {/* Panneau décoratif */}
      <div className="relative hidden overflow-hidden bg-encre lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="onde absolute -right-40 -bottom-40 h-[34rem] w-[34rem] rounded-full border border-projecteur/25" aria-hidden="true" />
        <div className="onde-2 absolute -right-24 -bottom-24 h-[24rem] w-[24rem] rounded-full border border-projecteur/35" aria-hidden="true" />
        <LogoSymbole className="h-16 w-16" clair />
        <m.p
          className="relative max-w-md font-titre text-4xl leading-tight font-bold text-creme"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          Chaque jeune porte en lui un talent. <span className="text-projecteur">Notre mission est de le révéler.</span>
        </m.p>
        <p className="relative text-sm text-creme/50">Espace réservé à l'équipe de Lelou Slam</p>
      </div>

      {/* Formulaire */}
      <div className="flex items-center justify-center px-5 py-12">
        <m.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <LogoSymbole className="mb-8 h-14 w-14 lg:hidden" />
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-colline-clair px-3 py-1 text-xs font-semibold text-colline">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" /> Espace équipe
          </div>
          <h1 className="font-titre text-3xl font-bold">Connexion</h1>
          <p className="mt-2 text-encre-doux">Utilise l'identifiant que l'administrateur t'a donné.</p>

          <form onSubmit={envoyer} className="mt-8 space-y-5" noValidate>
            <AlerteFormulaire message={erreur} />
            <ChampTexte
              etiquette="Identifiant"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
            />
            <div className="relative">
              <ChampTexte
                etiquette="Mot de passe"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                className="absolute right-1.5 bottom-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-encre-doux hover:text-encre"
                aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <BoutonEnvoi enCours={enCours}>Se connecter</BoutonEnvoi>
          </form>
        </m.div>
      </div>
    </div>
  );
}
