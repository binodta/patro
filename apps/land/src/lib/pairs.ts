/**
 * The conversions with pages of their own, chosen by what people search:
 * "ropani to square feet", "bigha to kattha" (.arch/0008).
 */
import type { Unit } from "./units.ts";

export interface Pair {
  slug: string;
  from: Unit;
  to: Unit;
}

const slugName: Partial<Record<Unit, string>> = { sqft: "square-feet", sqm: "square-metre" };
const pair = (from: Unit, to: Unit): Pair => ({ slug: `${slugName[from] ?? from}-to-${slugName[to] ?? to}`, from, to });

export const pairs: Pair[] = [
  pair("ropani", "sqft"),
  pair("ropani", "sqm"),
  pair("ropani", "aana"),
  pair("aana", "sqft"),
  pair("aana", "sqm"),
  pair("ropani", "kattha"),
  pair("bigha", "kattha"),
  pair("bigha", "sqft"),
  pair("bigha", "ropani"),
  pair("kattha", "sqft"),
  pair("kattha", "sqm"),
  pair("dhur", "sqft"),
];

/** The amounts each pair page tabulates. */
export const TABLE_AMOUNTS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100];
