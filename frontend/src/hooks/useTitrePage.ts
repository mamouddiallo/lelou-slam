import { useEffect } from "react";

/** Titre de l'onglet du navigateur (et du partage) pour chaque page. */
export function useTitrePage(titre: string | undefined) {
  useEffect(() => {
    if (titre) document.title = `${titre} · Lelou Slam`;
  }, [titre]);
}
