import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";

import { MotParMot } from "../components/animations/MotParMot";
import { BoutonMagnetique } from "../components/ui/BoutonMagnetique";

interface Props {
  titre: string;
  texte: string;
  /** true pour la page 404 */
  introuvable?: boolean;
}

/** Page provisoire, en attendant la construction des pages détaillées. */
export function EnConstruction({ titre, texte, introuvable = false }: Props) {
  useEffect(() => {
    document.title = `${titre} · Lelou Slam`;
  }, [titre]);

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-start justify-center px-5 py-24 sm:px-8">
      <p className="mb-4 text-sm font-semibold tracking-[0.18em] text-colline uppercase">
        {introuvable ? "Erreur 404" : "Bientôt en ligne"}
      </p>
      <h1 className="text-5xl font-bold md:text-7xl">
        <MotParMot texte={titre} />
      </h1>
      <p className="mt-6 text-lg text-encre-doux">{texte}</p>
      <div className="mt-10">
        <BoutonMagnetique vers="/" variante="fantome">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Retour à l'accueil
        </BoutonMagnetique>
      </div>
    </section>
  );
}
