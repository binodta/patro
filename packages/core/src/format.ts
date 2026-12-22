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

// The column heads of a month grid, as printed patros write them.
const WEEKDAYS_SHORT: Record<Locale, string[]> = {
  ne: ["आइत", "सोम", "मङ्गल", "बुध", "बिही", "शुक्र", "शनि"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

/** The weekday's name, 0 = Sunday; `short` gives a month grid's column head. */
export function weekdayName(weekday: number, lang: Locale, short = false): string {
  return (short ? WEEKDAYS_SHORT : WEEKDAYS)[lang][weekday];
}

/** The weekday of an AD day (`YYYY-MM-DD`), 0 = Sunday. */
export function weekdayOf(adDay: string): number {
  return new Date(`${adDay}T00:00:00Z`).getUTCDay();
}

// AD month names are kept here rather than taken from Intl: browsers ship
// different ICU data, and Chromium's has no Nepali month names, so Intl would
// print "April" on one machine and "अप्रिल" on another.
const AD_MONTHS: Record<Locale, string[]> = {
  ne: ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** An AD month's name, 1-12; `short` gives "Dec" in English (Nepali names are already short). */
export function adMonthName(month: number, lang: Locale, short = false): string {
  const name = AD_MONTHS[lang][month - 1];
  return short && lang === "en" ? name.slice(0, 3) : name;
}

/** An AD day (`YYYY-MM-DD`) as "22 December 2026" or "२२ डिसेम्बर २०२६". */
export function formatADDate(adDay: string, lang: Locale): string {
  const [year, month, day] = adDay.split("-").map(Number);
  return `${numeral(day, lang)} ${adMonthName(month, lang)} ${numeral(year, lang)}`;
}
