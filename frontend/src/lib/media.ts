/**
 * L'API renvoie des adresses complètes (ex. http://backend:8000/media/talents/photo.jpg).
 * « backend » n'existe que dans Docker : on garde seulement /media/…, que Vite renvoie vers Django.
 */
export function urlMedia(url: string | null | undefined) {
  if (!url) return null;
  try {
    const { pathname } = new URL(url, window.location.origin);
    return pathname;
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
