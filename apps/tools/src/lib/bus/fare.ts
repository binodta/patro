/**
 * Inter-province bus fares (.arch/0008), from the Department of Transport
 * Management's notice of 2083/03/18: a fixed fare for each listed route
 * (routes.json, built by tools/fares/build.py), and a rate per km for a
 * person on routes the list does not name. A deluxe bus may charge 20%
 * over the normal fare, and a super deluxe 20% over the deluxe fare.
 */

export interface Route {
  id: number;
  route: string;
  km: number;
  normal: number;
  deluxe: number;
  super: number;
}

export type Road = "long" | "mid" | "pokhara";

/** Rs per km per person. */
export const PER_KM: Record<Road, number> = {
  long: 3.52, // Terai, over 250 km, paved or gravel
  mid: 3.61, // 25 to 250 km, paved or gravel
  pokhara: 3.89, // Kathmandu–Pokhara and Pokhara–Narayanghat
};
export const MIN_KM = 25;

export interface Fare {
  normal: number;
  deluxe: number;
  super: number;
}

/** A fare by distance, rounded to the rupee as the notice's list is. */
export function fareByKm(km: number, road: Road): Fare {
  const normal = Math.round(km * PER_KM[road]);
  const deluxe = Math.round(normal * 1.2);
  return { normal, deluxe, super: Math.round(deluxe * 1.2) };
}

/** A name for matching: lower case, without "h", as DoTM spells Dhangadhi and Dhangadi both. */
export const searchKey = (text: string) => text.toLowerCase().replaceAll("h", "");

/** The words of a query, as search keys. */
export const queryWords = (query: string) => searchKey(query).split(/[\s,–-]+/).filter(Boolean);

/** Routes whose name holds every word of the query, in any order. */
export function findRoutes(routes: Route[], query: string): Route[] {
  const words = queryWords(query);
  return routes.filter((r) => words.every((w) => searchKey(r.route).includes(w)));
}
