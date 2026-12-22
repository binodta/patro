/**
 * Numbers for people: Nepali digits on Nepali pages, lakh-style grouping
 * (1,00,000) as Nepal writes it, and no Intl, whose data differs by browser.
 */
import type { Locale } from "./i18n.ts";

export function digits(text: string, lang: Locale): string {
  return lang === "ne" ? text.replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) : text;
}

/** Rounds to `decimals`, drops trailing zeros: 508.737, 5476, 0.5. */
export function plain(n: number, decimals: number): string {
  return String(Number(n.toFixed(decimals)));
}

/** Groups the whole part lakh-style: 72900 -> "72,900", 107639.1 -> "1,07,639.1". */
export function grouped(text: string): string {
  const [whole, frac] = text.split(".");
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return (rest ? `${rest},${last3}` : last3) + (frac ? `.${frac}` : "");
}

/** How many decimals an amount shows: fewer for big numbers. */
export const decimalsFor = (n: number) => (n >= 1000 ? 2 : n >= 1 ? 3 : 4);

/** An amount for reading: grouped, rounded, in the page's digits. */
export function amount(n: number, lang: Locale): string {
  return digits(grouped(plain(n, decimalsFor(n))), lang);
}
