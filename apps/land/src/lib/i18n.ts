/**
 * Every string the land converter shows, in both languages, and the page
 * paths. Nepali is the default, at /land; English is at /land/en.
 */
import type { Unit } from "./units.ts";

export type Locale = "ne" | "en";

export const BASE = "/land";
export const SITE = "https://400bc.com";

export const prefix = (lang: Locale) => (lang === "en" ? `${BASE}/en` : BASE);

/** A page's path in a language: pagePath("en", "/ropani-to-square-feet"). */
export const pagePath = (lang: Locale, path: string) => prefix(lang) + (path === "/" ? "" : path);

export const unitNames: Record<Locale, Record<Unit, string>> = {
  ne: {
    ropani: "रोपनी", aana: "आना", paisa: "पैसा", daam: "दाम",
    bigha: "बिघा", kattha: "कट्ठा", dhur: "धुर",
    sqft: "वर्ग फिट", sqm: "वर्ग मिटर", acre: "एकड", hectare: "हेक्टर",
  },
  en: {
    ropani: "ropani", aana: "aana", paisa: "paisa", daam: "daam",
    bigha: "bigha", kattha: "kattha", dhur: "dhur",
    sqft: "square feet", sqm: "square metres", acre: "acres", hectare: "hectares",
  },
};

export const dictionary = {
  ne: {
    name: "जग्गा नाप परिवर्तक",
    short: "जग्गा नाप",
    intro: "कुनै पनि खानामा नाप लेख्नुहोस्: बाँकी सबै आफैं बदलिन्छन्।",
    hill: "रोपनी–आना–पैसा–दाम (पहाड र उपत्यका)",
    terai: "बिघा–कट्ठा–धुर (तराई)",
    alsoIs: "अर्थात्",
    invalid: "अङ्कमा लेख्नुहोस्।",
    atAGlance: "एकाइहरू एकै ठाउँमा",
    unit: "एकाइ",
    common: "धेरै खोजिने रूपान्तरण",
    lalpurja: "लालपुर्जामा लेखिएको नाप नै आधिकारिक हो। यहाँका अङ्क नापी विभागका परिभाषा अनुसार हिसाब गरिएका हुन्।",
    switchLang: "English",
    calendar: "नेपाली पात्रो",
    home: "400bc.com का अरू औजार",
    notFound: "यो पेज भेटिएन।",
    backToConverter: "जग्गा नाप परिवर्तकमा जानुहोस्",
    questions: "प्रश्नहरू",
  },
  en: {
    name: "Land area converter",
    short: "Land area",
    intro: "Type an area in any box: the others change to match.",
    hill: "Ropani–aana–paisa–daam (hills and the Valley)",
    terai: "Bigha–kattha–dhur (Terai)",
    alsoIs: "also",
    invalid: "Type a number.",
    atAGlance: "The units at a glance",
    unit: "Unit",
    common: "Common conversions",
    lalpurja: "The area written on the lalpurja is the official one. The figures here are calculated from the Survey Department's definitions.",
    switchLang: "नेपाली",
    calendar: "Nepali Patro (calendar)",
    home: "More tools on 400bc.com",
    notFound: "This page was not found.",
    backToConverter: "Go to the land area converter",
    questions: "Questions",
  },
} satisfies Record<Locale, Record<string, string>>;
