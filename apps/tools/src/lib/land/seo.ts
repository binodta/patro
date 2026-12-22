/** Titles, descriptions and structured data for the land pages (.arch/0008). */
import { amount } from "../format.ts";
import { SITE, dictionary, pagePath, unitNames, type Locale } from "./i18n.ts";
import type { Pair } from "./pairs.ts";
import { fromSqft, toSqft } from "./units.ts";

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function homeMeta(lang: Locale) {
  return lang === "en"
    ? {
        title: "Land Area Converter Nepal: Ropani, Aana, Bigha, Kattha to Sq Ft | 400bc.com",
        description:
          "Convert land area in Nepal: ropani-aana-paisa-daam, bigha-kattha-dhur, square feet and square metres, all at once. 1 ropani = 5,476 sq ft, 1 bigha = 20 kattha = 72,900 sq ft.",
      }
    : {
        title: "जग्गा नाप परिवर्तक: रोपनी, आना, बिघा, कट्ठा, वर्ग फिट | 400bc.com",
        description:
          "रोपनी–आना–पैसा–दाम, बिघा–कट्ठा–धुर, वर्ग फिट र वर्ग मिटर एकैपटक बदल्नुहोस्। १ रोपनी = ५,४७६ वर्ग फिट, १ बिघा = २० कट्ठा = ७२,९०० वर्ग फिट।",
      };
}

/** "1 ropani = 5,476 square feet", in the page's language. */
export function oneIs(pair: Pair, lang: Locale): string {
  const u = unitNames[lang];
  return `${lang === "ne" ? "१" : "1"} ${u[pair.from]} = ${amount(fromSqft(toSqft(1, pair.from), pair.to), lang)} ${u[pair.to]}`;
}

export function pairTitle(pair: Pair, lang: Locale): string {
  const u = unitNames[lang];
  return lang === "en" ? `${cap(u[pair.from])} to ${cap(u[pair.to])}` : `${u[pair.from]} देखि ${u[pair.to]}`;
}

export function pairMeta(pair: Pair, lang: Locale) {
  const u = unitNames[lang];
  return lang === "en"
    ? {
        title: `${pairTitle(pair, lang)}: ${oneIs(pair, lang)} | 400bc.com`,
        description: `Convert ${u[pair.from]} to ${u[pair.to]}: ${oneIs(pair, lang)}. A table from 1 to 100 ${u[pair.from]}, and a converter for every Nepali land unit.`,
      }
    : {
        title: `${pairTitle(pair, lang)}: ${oneIs(pair, lang)} | 400bc.com`,
        description: `${u[pair.from]} लाई ${u[pair.to]} मा बदल्नुहोस्: ${oneIs(pair, lang)}। १ देखि १०० ${u[pair.from]} सम्मको तालिका, र सबै जग्गा नापको परिवर्तक।`,
      };
}

type JsonLd = Record<string, unknown>;

export function crumbs(lang: Locale, last?: [string, string]): JsonLd {
  const items: [string, string][] = [[dictionary[lang].name, "/"]];
  if (last) items.push(last);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + pagePath(lang, path) })),
  };
}

export function webApp(lang: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: dictionary[lang].name,
    url: SITE + pagePath(lang, "/"),
    inLanguage: lang,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "NPR" },
  };
}
