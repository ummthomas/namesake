import type { Geo, Popularity } from "@/lib/types";

// How popularity is worded, as on the website: see app/app/Card.tsx there.
export type Geos = Record<string, Geo>;

/** Whether a name is still in a place's charts. Charts end in different years, so this is relative to each one's latest. */
export const isCurrent = (p: Popularity, geos: Geos) => p.latest_year >= (geos[p.geo]?.last_year ?? p.latest_year);

/** Places a name charts now, then ones it used to; nearest to home first in each. */
export const byRelevance = (pop: Popularity[], geos: Geos) =>
  [...pop].sort((a, b) => Number(isCurrent(b, geos)) - Number(isCurrent(a, geos)) || (geos[a.geo]?.sort ?? 99) - (geos[b.geo]?.sort ?? 99));

/** Today's rank first, with the peak for context. */
export function popParts(p: Popularity, geos: Geos) {
  const g = geos[p.geo];
  const place = g?.label ?? p.geo;
  if (!isCurrent(p, geos)) return { flag: g?.flag ?? "", rank: null, place, when: `Peaked at #${p.best} in ${p.best_year}` };
  return { flag: g?.flag ?? "", rank: p.latest, place, when: p.best < p.latest ? `${p.latest_year}, peak #${p.best} in ${p.best_year}` : `${p.latest_year}, its highest yet` };
}
export function popLine(p: Popularity, geos: Geos) {
  const { flag, rank, place, when } = popParts(p, geos);
  return `${flag} ${rank ? `#${rank} in ${place} (${when})` : `Out of the charts in ${place}. ${when}`}`.trim();
}
/** The places to show: just the member's own if we know it, even when the name has never charted there. */
export const localPop = (pop: Popularity[], geos: Geos, home?: string, max = 3) => (home ? pop.filter((p) => p.geo === home) : byRelevance(pop, geos).slice(0, max));
export const notCharted = (geos: Geos, home?: string) =>
  home ? `Not in the top charts in ${geos[home]?.label ?? home} since ${geos[home]?.first_year ?? 1995}.` : "Not in the top charts since 1995. A rare find!";
