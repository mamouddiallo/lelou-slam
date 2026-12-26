/** Adresse à mettre dans un <iframe> pour une vidéo YouTube, sinon null (même règle que le backend). */
export function youtubeEmbed(lien: string | null | undefined) {
  if (!lien) return null;
  const trouve = lien.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/);
  return trouve ? `https://www.youtube-nocookie.com/embed/${trouve[1]}?autoplay=1` : null;
}
