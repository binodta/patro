/**
 * Nepal's old weights and measures, from the schedule of the Standard
 * Measurement and Weight Act, 2025 (1968): every weight in grams and every
 * measure in litres, as the Act gives them. The lal is the gold trade's
 * hundredth of a tola.
 */

/** Grams in one of each weight. */
export const GRAMS = {
  lal: 11.6638 / 100,
  tola: 11.6638, // the Act's "Kampani tola", 0.0116638 kg
  pau: 199.4508,
  ser: 933.1,
  dharni: 2393.4096,
  man: 37324.2,
  g: 1,
  kg: 1000,
} as const;

/** Litres in one of each measure. A pathi is 8 mana; a muri is 20 pathi. */
export const LITRES = {
  mana: 4.54596 / 8,
  pathi: 4.54596,
  muri: 4.54596 * 20,
  l: 1,
} as const;

export type Weight = keyof typeof GRAMS;
export type Measure = keyof typeof LITRES;

export const convertWeight = (value: number, from: Weight, to: Weight) => (value * GRAMS[from]) / GRAMS[to];
export const convertMeasure = (value: number, from: Measure, to: Measure) => (value * LITRES[from]) / LITRES[to];
