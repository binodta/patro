/**
 * Every string the pages show, in both languages. Nepali is the default and
 * lives at the root; English lives under /en (.arch/0001 §3a).
 */
import type { Locale } from "@patro/core";

export const dictionary = {
  ne: {
    siteName: "पात्रो",
    tagline: "नेपाली पात्रो: तिथि, चाडपर्व र सार्वजनिक बिदा",
    today: "आज",
    tomorrow: "भोलि",
    inDays: (n: string) => `${n} दिनमा`,
    holiday: "सार्वजनिक बिदा",
    redDay: "बिदा",
    upcoming: "आउँदा चाडपर्व",
    prevMonth: "अघिल्लो महिना",
    nextMonth: "अर्को महिना",
    backToToday: "आजमा फर्कनुहोस्",
    thisMonth: "यो महिना",
    provisional:
      "यो वर्षको पात्रो अझै प्रकाशित भएको छैन। मितिहरू अनुमानित हुन्।",
    noEvents: "यो वर्षका चाडपर्व अझै उपलब्ध छैनन्।",
    switchLang: "English",
    print: "छाप्नुहोस्",
    credit: "तिथि र चाडपर्व: नेपाल पञ्चाङ्ग निर्णायक समिति (Sajilo मार्फत)",
    convertTitle: "मिति बदल्नुहोस्",
    bsToAd: "बि.सं. बाट ई.सं.",
    adToBs: "ई.सं. बाट बि.सं.",
    year: "साल",
    month: "महिना",
    day: "गते",
    adDate: "ई.सं. मिति",
    openDay: "यो दिन हेर्नुहोस्",
    notANumber: "साल र गते अङ्कमा लेख्नुहोस्।",
    outOfRange: (from: string, to: string) => `बि.सं. ${from} देखि ${to} सम्मका मिति मात्र मिल्छन्।`,
    dayTooLarge: (month: string, days: string) => `${month} मा ${days} दिन मात्र छन्।`,
  },
  en: {
    siteName: "Patro",
    tagline: "Nepali calendar: tithi, festivals and public holidays",
    today: "Today",
    tomorrow: "Tomorrow",
    inDays: (n: string) => `in ${n} days`,
    holiday: "Public holiday",
    redDay: "Holiday",
    upcoming: "Coming up",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    backToToday: "Back to today",
    thisMonth: "This month",
    provisional:
      "This year's calendar is not published yet. Dates are projected.",
    noEvents: "Festivals for this year are not available yet.",
    switchLang: "नेपाली",
    print: "Print",
    credit: "Tithi and festivals: Nepal Panchanga Nirnayak Samiti (via Sajilo)",
    convertTitle: "Convert a date",
    bsToAd: "BS to AD",
    adToBs: "AD to BS",
    year: "Year",
    month: "Month",
    day: "Day",
    adDate: "AD date",
    openDay: "Open this day",
    notANumber: "Enter the year and day as numbers.",
    outOfRange: (from: string, to: string) => `Only dates from BS ${from} to ${to} can be converted.`,
    dayTooLarge: (month: string, days: string) => `${month} has only ${days} days.`,
  },
} satisfies Record<Locale, unknown>;

export type Dictionary = (typeof dictionary)["ne"];

/** The path prefix for a language: "" for Nepali, "/en" for English. */
export function prefix(lang: Locale): string {
  return lang === "en" ? "/en" : "";
}

/** The same page in the other language. */
export function otherLangPath(lang: Locale, path: string): string {
  return lang === "en" ? path.replace(/^\/en/, "") || "/" : `/en${path === "/" ? "" : path}`;
}
