/**
 * Nepal's land units (.arch/0008). Every unit is defined exactly in square
 * feet: a ropani is 74 ft x 74 ft, a bigha 270 ft x 270 ft, and the smaller
 * units are fixed fractions of them. Metric figures come from the
 * international foot (0.3048 m), so they are exact too, only rounded for show.
 */

/** Square feet in one of each unit. */
export const SQFT = {
  ropani: 5476,
  aana: 5476 / 16, // 342.25
  paisa: 5476 / 64, // 85.5625
  daam: 5476 / 256, // 21.390625
  bigha: 72900,
  kattha: 72900 / 20, // 3645
  dhur: 72900 / 400, // 182.25
  sqft: 1,
  sqm: 1 / 0.09290304,
  acre: 43560,
  hectare: 10000 / 0.09290304,
} as const;

export type Unit = keyof typeof SQFT;

/** The hill system, as written on a lalpurja: ropani-aana-paisa-daam. */
export interface Hill {
  ropani: number;
  aana: number;
  paisa: number;
  daam: number;
}

/** The Terai system: bigha-kattha-dhur. */
export interface Terai {
  bigha: number;
  kattha: number;
  dhur: number;
}

export function toSqft(value: number, unit: Unit): number {
  return value * SQFT[unit];
}

export function fromSqft(sqft: number, unit: Unit): number {
  return sqft / SQFT[unit];
}

export function hillToSqft(h: Hill): number {
  return h.ropani * SQFT.ropani + h.aana * SQFT.aana + h.paisa * SQFT.paisa + h.daam * SQFT.daam;
}

export function teraiToSqft(t: Terai): number {
  return t.bigha * SQFT.bigha + t.kattha * SQFT.kattha + t.dhur * SQFT.dhur;
}

/**
 * An area in whole ropani, aana and paisa, and daam to two decimals. Counted
 * in hundredths of a daam, so a rounded 4.00 daam carries into a paisa.
 */
export function sqftToHill(sqft: number): Hill {
  const h = Math.round((sqft / SQFT.daam) * 100);
  return {
    ropani: Math.floor(h / 25600),
    aana: Math.floor((h % 25600) / 1600),
    paisa: Math.floor((h % 1600) / 400),
    daam: (h % 400) / 100,
  };
}

/** An area in whole bigha and kattha, and dhur to two decimals. */
export function sqftToTerai(sqft: number): Terai {
  const h = Math.round((sqft / SQFT.dhur) * 100);
  return {
    bigha: Math.floor(h / 40000),
    kattha: Math.floor((h % 40000) / 2000),
    dhur: (h % 2000) / 100,
  };
}

/**
 * Reads a typed number: ASCII or Devanagari digits, commas allowed, empty is
 * 0. NaN for anything else, or a negative number.
 */
export function parseAmount(text: string): number {
  const ascii = text.trim().replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/,/g, "");
  if (ascii === "") return 0;
  if (!/^\d*\.?\d*$/.test(ascii) || ascii === ".") return NaN;
  return Number(ascii);
}
