/**
 * Adresse d'une photo ou d'un son renvoyée par l'API.
 * - En local, Django renvoie http://localhost:8000/media/… (ou http://backend:8000/media/… dans Docker) :
 *   on garde seulement /media/…, que Vite renvoie vers Django.
 * - En ligne, les fichiers sont sur Cloudinary (https://res.cloudinary.com/…) : l'adresse est gardée telle quelle.
 */
export function urlMedia(url: string | null | undefined) {
  if (!url) return null;
  try {
    const adresse = new URL(url, window.location.origin);
    return adresse.pathname.startsWith("/media/") ? adresse.pathname : adresse.href;
  } catch {
    return url;
  }
}

/** Initiales pour les fiches sans photo : « La Voix du Fouta » → « LV ». */
export function initiales(nom: string) {
  return nom
    .split(/\s+/)
    .filter((mot) => mot.length > 2 || /^[A-Z]/.test(mot))
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase())
    .join("");
}
