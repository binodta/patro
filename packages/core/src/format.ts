/**
 * Numerals and BS date text, in whichever language the page is in.
 *
 * Nepali gets Devanagari numerals throughout; English gets ASCII. Month names
 * come from `range.json`, so no client keeps its own list.
 */
import type { BSDate, RangeFile } from "./calendar";

export type Locale = "ne" | "en";

const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

/** Rewrites every ASCII digit in a string as its Devanagari equivalent. */
export function toDevanagariDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => DEVANAGARI_DIGITS[Number(d)]);
}

/** Rewrites every Devanagari digit in a string as ASCII, for parsing input. */
export function toASCIIDigits(value: string): string {
  return value.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
}

/** A number in the locale's digits, with no grouping (years, days). */
export function numeral(n: number, lang: Locale): string {
  return lang === "en" ? String(n) : toDevanagariDigits(String(n));
}

/** "पुष ७, २०८३" or "Poush 7, 2083". */
export function formatBSDate(range: RangeFile, date: BSDate, lang: Locale): string {
  const names = lang === "en" ? range.month_names.en : range.month_names.ne;
  return `${names[date.month - 1]} ${numeral(date.day, lang)}, ${numeral(date.year, lang)}`;
}

/** The URL path of a BS day, "/2083/09/07", which is also its share link. */
export function bsPath(date: BSDate): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `/${date.year}/${pad(date.month)}/${pad(date.day)}`;
}

const WEEKDAYS: Record<Locale, string[]> = {
  ne: ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

/** The weekday's name, 0 = Sunday. */
export function weekdayName(weekday: number, lang: Locale): string {
  return WEEKDAYS[lang][weekday];
}

/** The weekday of an AD day (`YYYY-MM-DD`), 0 = Sunday. */
export function weekdayOf(adDay: string): number {
  return new Date(`${adDay}T00:00:00Z`).getUTCDay();
}

/** An AD day as "22 December 2026", or in Nepali as ICU writes it ("२०२६ डिसेम्बर २२"). */
export function formatADDate(adDay: string, lang: Locale): string {
  const text = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "ne-NP", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${adDay}T00:00:00Z`));
  // Some ICU builds hand back Latin digits for ne-NP; the swap makes the
  // output the same either way.
  return lang === "en" ? text : toDevanagariDigits(text);
}
