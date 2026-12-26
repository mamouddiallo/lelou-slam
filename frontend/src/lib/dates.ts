const fuseau = "Africa/Conakry";

/** { jour: "16", mois: "janv.", heure: "16:00", complete: "samedi 16 janvier 2027" } */
export function decouperDate(iso: string) {
  const date = new Date(iso);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau, ...options }).format(date);
  return {
    jour: format({ day: "numeric" }),
    mois: format({ month: "short" }).replace(".", ""),
    heure: format({ hour: "2-digit", minute: "2-digit" }),
    complete: format({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  };
}

export function dateCourte(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau, day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso),
  );
}
