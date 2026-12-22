/**
 * A household electricity bill (single phase, 230 V), from the Electricity
 * Regulatory Commission's tariff order of 2078 Kartik 08, in force from
 * the Poush 2078 bill (.arch/0008). Each month has a minimum (service)
 * charge set by the band the month's units fall in, and an energy charge
 * by band: each unit is charged at its own band's rate.
 */

export type Meter = 5 | 15 | 30 | 60;
export const METERS: Meter[] = [5, 15, 30, 60];

/** Upper limit of each band in units (kWh) a month; Infinity for the last. */
export const BANDS = [20, 30, 50, 100, 250, Infinity];

/** Per meter: each band's monthly minimum charge (Rs) and energy rate (Rs a unit). */
export const TARIFF: Record<Meter, { minimum: number[]; rate: number[] }> = {
  5: { minimum: [30, 50, 50, 75, 100, 150], rate: [0, 6.5, 8, 9.5, 9.5, 11] },
  15: { minimum: [50, 75, 75, 100, 125, 175], rate: [4, 6.5, 8, 9.5, 9.5, 11] },
  30: { minimum: [75, 100, 100, 125, 150, 200], rate: [5, 6.5, 8, 9.5, 9.5, 11] },
  60: { minimum: [125, 125, 125, 150, 200, 250], rate: [6, 6.5, 8, 9.5, 9.5, 11] },
};
/** A 5 A meter over 20 units pays Rs 3 a unit for its first 20. */
export const FIVE_AMP_FIRST_20 = 3;

export interface BandRow {
  from: number;
  to: number;
  units: number;
  rate: number;
  charge: number;
}

export interface Bill {
  minimum: number;
  rows: BandRow[];
  energy: number;
  total: number;
}

export function neaBill(units: number, meter: Meter): Bill {
  const t = TARIFF[meter];
  const band = BANDS.findIndex((upTo) => units <= upTo);
  const rows: BandRow[] = [];
  let from = 0;
  for (let i = 0; i < BANDS.length && units > from; i++) {
    const to = BANDS[i];
    const used = Math.min(units, to) - from;
    const rate = i === 0 && meter === 5 && units > 20 ? FIVE_AMP_FIRST_20 : t.rate[i];
    rows.push({ from: from + 1, to: Math.min(units, to), units: used, rate, charge: used * rate });
    from = to;
  }
  const energy = rows.reduce((sum, r) => sum + r.charge, 0);
  return { minimum: t.minimum[band], rows, energy, total: t.minimum[band] + energy };
}
