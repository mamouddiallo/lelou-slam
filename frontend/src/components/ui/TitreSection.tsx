import type { ReactNode } from "react";

import { Apparition } from "../animations/Apparition";

interface Props {
  surtitre: string;
  titre: ReactNode;
  description?: string;
  action?: ReactNode;
  clair?: boolean;
}

/** En-tête de section commun : surtitre, titre, description et action à droite. */
export function TitreSection({ surtitre, titre, description, action, clair = false }: Props) {
  return (
    <Apparition className="mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className={`mb-3 text-sm font-semibold tracking-[0.18em] uppercase ${clair ? "text-projecteur" : "text-colline"}`}>
          {surtitre}
        </p>
        <h2 className="text-3xl font-bold md:text-5xl">{titre}</h2>
        {description && (
          <p className={`mt-4 text-lg leading-relaxed ${clair ? "text-creme/70" : "text-encre-doux"}`}>{description}</p>
        )}
      </div>
      {action}
    </Apparition>
  );
}
