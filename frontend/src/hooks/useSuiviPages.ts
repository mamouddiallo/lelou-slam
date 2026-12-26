import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

import { api } from "../api/client";

/**
 * Envoie une « page vue » anonyme au backend à chaque changement de page.
 * Le backend n'enregistre aucune adresse IP (voir apps/analytics).
 */
export function useSuiviPages() {
  const { pathname, search } = useLocation();
  const premierePage = useRef(true);

  useEffect(() => {
    const parametres = new URLSearchParams(search);
    api
      .post("/track/", {
        chemin: pathname,
        // Le site d'origine n'a de sens que pour la première page de la visite
        referent: premierePage.current ? document.referrer : "",
        utm_source: parametres.get("utm_source") ?? "",
      })
      .catch(() => {
        /* le suivi ne doit jamais gêner la navigation */
      });
    premierePage.current = false;
  }, [pathname, search]);
}
