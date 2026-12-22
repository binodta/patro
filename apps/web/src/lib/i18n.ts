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
