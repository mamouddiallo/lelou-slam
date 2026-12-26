import { m } from "motion/react";
import { Table2, LineChart } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import type { LigneClassement, PointSerie } from "../types";

/*
 * Graphiques en SVG « faits main » : aucune bibliothèque à télécharger.
 * Couleurs des séries validées (lisibles par les daltoniens) :
 *   visiteurs  #2f7a4f (vert, trait plein + aire)
 *   pages vues #c98a00 (or, trait pointillé)  → contraste faible : légende, info-bulle et tableau l'accompagnent
 */
const SERIE_VISITEURS = "#2f7a4f";
const SERIE_PAGES = "#c98a00";
const ENCRE_DOUX = "#3b4a42";

const formatJour = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short" });
const formatJourLong = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const formatMois = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "short" });
const formatMoisLong = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" });
// Les dates de la série sont déjà des jours de Conakry (AAAA-MM-JJ) : on les lit en UTC

const nombre = new Intl.NumberFormat("fr-FR");

/** Graduations « rondes » : 0, 5, 10, 15… ou 0, 50, 100… */
function graduations(max: number, nombre = 4) {
  if (max <= 0) return [0, 1];
  const brut = max / nombre;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map((p) => p * puissance).find((p) => p >= brut) ?? brut;
  const haut = Math.ceil(max / pas) * pas;
  return Array.from({ length: Math.round(haut / pas) + 1 }, (_, i) => Math.round(i * pas * 100) / 100);
}

function useLargeur<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [largeur, setLargeur] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const observateur = new ResizeObserver(([entree]) => setLargeur(entree.contentRect.width));
    observateur.observe(ref.current);
    return () => observateur.disconnect();
  }, []);
  return [ref, largeur] as const;
}

function Legende() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-encre-doux">
      <span className="inline-flex items-center gap-2">
        <span className="h-0.5 w-5 rounded-full" style={{ background: SERIE_VISITEURS }} aria-hidden="true" /> Visiteurs
      </span>
      <span className="inline-flex items-center gap-2">
        <svg width="20" height="2" aria-hidden="true">
          <line x1="0" y1="1" x2="20" y2="1" stroke={SERIE_PAGES} strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        Pages vues
      </span>
    </div>
  );
}

/** Courbe des visites avec curseur et info-bulle, et sa version tableau. */
export function GraphiqueVisites({ points, regroupement }: { points: PointSerie[]; regroupement: "jour" | "mois" }) {
  const [refBoite, largeur] = useLargeur<HTMLDivElement>();
  const [survol, setSurvol] = useState<number | null>(null);
  const [vueTableau, setVueTableau] = useState(false);

  const hauteur = 260;
  const marge = { haut: 12, droite: 12, bas: 28, gauche: 40 };
  const l = Math.max(0, largeur - marge.gauche - marge.droite);
  const h = hauteur - marge.haut - marge.bas;

  const echelle = useMemo(() => graduations(Math.max(1, ...points.map((p) => Math.max(p.visiteurs, p.pages_vues)))), [points]);
  const maxY = echelle[echelle.length - 1];
  const x = (i: number) => (points.length <= 1 ? l / 2 : (i / (points.length - 1)) * l);
  const y = (v: number) => h - (v / maxY) * h;

  const ligne = (cle: "visiteurs" | "pages_vues") => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[cle]).toFixed(1)}`).join("");
  const aire = points.length ? `${ligne("visiteurs")}L${x(points.length - 1)},${h}L0,${h}Z` : "";

  const libelleCourt = (iso: string) => (regroupement === "mois" ? formatMois.format(new Date(iso)) : formatJour.format(new Date(iso))).replace(".", "");
  const libelleLong = (iso: string) => (regroupement === "mois" ? formatMoisLong : formatJourLong).format(new Date(iso));

  // Une étiquette tous les N points pour qu'elles ne se chevauchent pas
  const pasEtiquette = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(l / 64))));

  function surDeplacement(e: PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const position = ((e.clientX - rect.left) / rect.width) * (points.length - 1);
    setSurvol(Math.max(0, Math.min(points.length - 1, Math.round(position))));
  }

  const total = points.reduce((s, p) => s + p.visiteurs, 0);
  const point = survol !== null ? points[survol] : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Legende />
        <button
          type="button"
          onClick={() => setVueTableau((v) => !v)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm text-encre-doux hover:bg-encre/5 hover:text-encre"
        >
          {vueTableau ? <LineChart className="h-4 w-4" aria-hidden="true" /> : <Table2 className="h-4 w-4" aria-hidden="true" />}
          {vueTableau ? "Voir la courbe" : "Voir le tableau"}
        </button>
      </div>

      {vueTableau ? (
        <div className="max-h-[260px] overflow-y-auto rounded-2xl ring-1 ring-encre/8">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-creme text-left text-encre-doux">
              <tr>
                <th className="px-4 py-2 font-medium">{regroupement === "mois" ? "Mois" : "Jour"}</th>
                <th className="px-4 py-2 text-right font-medium">Visiteurs</th>
                <th className="px-4 py-2 text-right font-medium">Pages vues</th>
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.periode} className="border-t border-encre/6">
                  <td className="px-4 py-2 first-letter:uppercase">{libelleLong(p.periode)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{nombre.format(p.visiteurs)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{nombre.format(p.pages_vues)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={refBoite} className="relative" style={{ height: hauteur }}>
          {largeur > 0 && (
            <svg width={largeur} height={hauteur} role="img" aria-label={`Courbe des visites : ${nombre.format(total)} visiteurs sur la période`}>
              <g transform={`translate(${marge.gauche},${marge.haut})`}>
                {/* Grille discrète */}
                {echelle.map((v) => (
                  <g key={v} transform={`translate(0,${y(v)})`}>
                    <line x1={0} x2={l} stroke="#14231b" strokeOpacity={v === 0 ? 0.25 : 0.07} />
                    <text x={-10} dy="0.32em" textAnchor="end" fontSize="12" fill={ENCRE_DOUX} className="tabular-nums">
                      {nombre.format(v)}
                    </text>
                  </g>
                ))}
                {points.map((p, i) =>
                  (i % pasEtiquette === 0 && (i === points.length - 1 || x(points.length - 1) - x(i) >= 56)) || i === points.length - 1 ? (
                    <text
                      key={p.periode}
                      x={x(i)}
                      y={h + 20}
                      textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                      fontSize="12"
                      fill={ENCRE_DOUX}
                    >
                      {libelleCourt(p.periode)}
                    </text>
                  ) : null,
                )}

                {/* Séries : l'aire « pousse » depuis la ligne de base (transform seulement) */}
                <m.g
                  key={`${regroupement}-${points.length}`}
                  style={{ originY: 1 }} /* l'aire monte depuis la ligne de base */
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                >
                  <path d={aire} fill={SERIE_VISITEURS} fillOpacity={0.1} />
                  <path d={ligne("pages_vues")} fill="none" stroke={SERIE_PAGES} strokeWidth={2} strokeDasharray="5 4" strokeLinejoin="round" strokeLinecap="round" />
                  <path d={ligne("visiteurs")} fill="none" stroke={SERIE_VISITEURS} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                </m.g>

                {/* Curseur */}
                {point && survol !== null && (
                  <g pointerEvents="none">
                    <line x1={x(survol)} x2={x(survol)} y1={0} y2={h} stroke="#14231b" strokeOpacity={0.25} />
                    <circle cx={x(survol)} cy={y(point.pages_vues)} r={4.5} fill={SERIE_PAGES} stroke="#fff" strokeWidth={2} />
                    <circle cx={x(survol)} cy={y(point.visiteurs)} r={4.5} fill={SERIE_VISITEURS} stroke="#fff" strokeWidth={2} />
                  </g>
                )}
                <rect
                  width={l}
                  height={h}
                  fill="transparent"
                  style={{ touchAction: "pan-y" }}
                  onPointerMove={surDeplacement}
                  onPointerDown={surDeplacement}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setSurvol(null)} /* au doigt, l'info-bulle reste après le toucher */
                />
              </g>
            </svg>
          )}

          {point && survol !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 w-44 rounded-2xl bg-encre px-3.5 py-2.5 text-sm text-creme shadow-lg"
              style={{
                // À droite du curseur, ou à gauche s'il n'y a plus la place : les points restent visibles
                left: marge.gauche + x(survol) + 196 > largeur ? marge.gauche + x(survol) - 188 : marge.gauche + x(survol) + 12,
              }}
              role="status"
            >
              <p className="mb-1 text-xs text-creme/70 first-letter:uppercase">{libelleLong(point.periode)}</p>
              <p className="flex justify-between gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: SERIE_VISITEURS, boxShadow: "0 0 0 1px #f6f1e7" }} /> Visiteurs
                </span>
                <span className="font-semibold tabular-nums">{nombre.format(point.visiteurs)}</span>
              </p>
              <p className="flex justify-between gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: SERIE_PAGES }} /> Pages vues
                </span>
                <span className="font-semibold tabular-nums">{nombre.format(point.pages_vues)}</span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Classement en barres horizontales (pages, sources, appareils). Une seule couleur : c'est une quantité. */
export function BarresClassement({
  lignes,
  enPourcentage = false,
  libelleVide = "Pas encore de visites sur cette période.",
}: {
  lignes: LigneClassement[];
  enPourcentage?: boolean;
  libelleVide?: string;
}) {
  if (!lignes.length) return <p className="py-6 text-sm text-encre-doux">{libelleVide}</p>;
  const max = Math.max(...lignes.map((li) => li.visiteurs), 1);
  const total = lignes.reduce((s, li) => s + li.visiteurs, 0) || 1;

  return (
    <ol className="space-y-3">
      {lignes.map((li, i) => {
        const valeur = enPourcentage ? `${Math.round((li.visiteurs / total) * 100)} %` : nombre.format(li.visiteurs);
        return (
          <li
            key={li.cle}
            className="group"
            title={`${li.libelle} : ${nombre.format(li.visiteurs)} visiteurs, ${nombre.format(li.pages_vues)} pages vues`}
          >
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{li.libelle}</span>
              <span className="shrink-0 font-semibold tabular-nums">{valeur}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-encre/6">
              <m.div
                className="h-full rounded-full transition-opacity group-hover:opacity-80"
                style={{ background: SERIE_VISITEURS, width: `${(li.visiteurs / max) * 100}%`, transformOrigin: "left" }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
