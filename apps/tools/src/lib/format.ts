/**
 * Numbers for people: Nepali digits on Nepali pages, lakh-style grouping
 * (1,00,000) as Nepal writes it, and no Intl, whose data differs by browser.
 */
import type { Locale } from "./site.ts";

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

/** Rupees and other money: two decimals, grouped, in the page's digits. */
export function money(n: number, lang: Locale): string {
  return digits(grouped(n.toFixed(2)), lang);
}

/** Whole rupees, grouped: tax and loan totals. */
export function rupees(n: number, lang: Locale): string {
  return digits(grouped(String(Math.round(n))), lang);
}

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ne: ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
};

/** An AD date for reading: "22 December 2026", "२२ डिसेम्बर २०२६". */
export function adDate(iso: string, lang: Locale): string {
  const [y, m, d] = iso.split("-").map(Number);
  return digits(`${d} ${MONTHS[lang][m - 1]} ${y}`, lang);
}
