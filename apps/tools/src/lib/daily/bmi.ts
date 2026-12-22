/** Body mass index: kg ÷ m², with the WHO's adult bands. */

export type Band = "under" | "normal" | "over" | "obese";

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;

export const feetToCm = (feet: number, inches: number) => (feet * 12 + inches) * 2.54;

export function band(value: number): Band {
  if (value < 18.5) return "under";
  if (value < 25) return "normal";
  if (value < 30) return "over";
  return "obese";
}

/** The weights in the WHO's normal band (18.5 to 24.9) at a height. */
export const normalRange = (cm: number): [number, number] => [18.5 * (cm / 100) ** 2, 24.9 * (cm / 100) ** 2];
