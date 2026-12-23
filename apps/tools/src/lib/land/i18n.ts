/**
 * The land converter's strings, in both languages, and its paths
 * (.arch/0008).
 */
import { href, type Locale } from "../site.ts";
import type { Unit } from "./units.ts";

export { SITE, type Locale } from "../site.ts";

/** A land page's path in a language: pagePath("en", "/ropani-to-square-feet"). */
export const pagePath = (lang: Locale, path: string) => href("land", lang, path);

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
    whole: "जम्मा",
    or: "वा",
    invalid: "अङ्कमा लेख्नुहोस्।",
    atAGlance: "एकाइहरू एकै ठाउँमा",
    unit: "एकाइ",
    common: "धेरै खोजिने रूपान्तरण",
    lalpurja: "लालपुर्जामा लेखिएको नाप नै आधिकारिक हो। यहाँका अङ्क नापी विभागका परिभाषा अनुसार हिसाब गरिएका हुन्।",
    questions: "प्रश्नहरू",
  },
  en: {
    name: "Land area converter",
    short: "Land area",
    intro: "Type an area in any box: the others change to match.",
    hill: "Ropani–aana–paisa–daam (hills and the Valley)",
    terai: "Bigha–kattha–dhur (Terai)",
    alsoIs: "also",
    whole: "In all",
    or: "or",
    invalid: "Type a number.",
    atAGlance: "The units at a glance",
    unit: "Unit",
    common: "Common conversions",
    lalpurja: "The area written on the lalpurja is the official one. The figures here are calculated from the Survey Department's definitions.",
    questions: "Questions",
  },
} satisfies Record<Locale, Record<string, string>>;
