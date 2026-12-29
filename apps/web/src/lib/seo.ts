/**
 * Search-facing copy and structured data (.arch/0006): each page type's
 * title and description built around what people type, in Nepali,
 * English and romanised Nepali ("aaja ko miti", "nepali patro"), plus
 * BreadcrumbList and WebApplication JSON-LD. Web only; the UI strings the
 * app shares stay in @patro/core.
 */
import {
  adMonthName,
  formatADDate,
  formatBSDate,
  numeral,
  weekdayName,
  weekdayOf,
  type BSDate,
  type Locale,
  type MonthInfo,
  type RangeFile,
} from "@patro/core";
import { pad2 } from "./data";
import { pagePath } from "./i18n";

export const SITE = "https://400bc.com";

const brand: Record<Locale, string> = { ne: "नेपाली पात्रो", en: "Nepali Patro" };

export interface Meta {
  title: string;
  description: string;
}

/** "डिसेम्बर २०२६ – जनवरी २०२७", or "Dec 2026 – Jan 2027" in English. */
export function adSpan(info: MonthInfo, lang: Locale): string {
  const start = new Date(`${info.startAD}T00:00:00Z`);
  const end = new Date(start.getTime() + (info.days - 1) * 86_400_000);
  const part = (d: Date) => `${adMonthName(d.getUTCMonth() + 1, lang, lang === "en")} ${numeral(d.getUTCFullYear(), lang)}`;
  return `${part(start)} – ${part(end)}`;
}

/** /calendar: today's date leads, for "aaja ko miti" and "nepali date today". */
export function homeMeta(range: RangeFile, today: BSDate, ad: string, tithi: string | undefined, lang: Locale): Meta {
  const bs = formatBSDate(range, today, lang);
  const year = numeral(today.year, lang);
  const weekday = weekdayName(weekdayOf(ad), lang);
  const adText = formatADDate(ad, lang);
  if (lang === "en") {
    return {
      title: `Nepali Calendar ${year} – Today's Date ${bs} | Nepali Patro`,
      description:
        `Today's Nepali date is ${bs}, ${weekday} (${adText})${tithi ? `, tithi ${tithi}` : ""}. ` +
        `Nepali patro ${year}: festivals, holidays and a BS to AD converter.`,
    };
  }
  return {
    title: `आजको मिति ${bs} | Nepali Patro ${today.year} – Today's Nepali Date`,
    description:
      `आजको नेपाली मिति ${bs}, ${weekday} (${adText})${tithi ? `, तिथि ${tithi}` : ""}। ` +
      `नेपाली पात्रो ${year}: तिथि, चाडपर्व, सार्वजनिक बिदा र मिति परिवर्तक (BS to AD)।`,
  };
}

/** /calendar/2083/09: "Poush 2083 calendar", with its AD months. */
export function monthMeta(info: MonthInfo, lang: Locale, hasEvents: boolean): Meta {
  const year = numeral(info.year, lang);
  const span = adSpan(info, lang);
  // A year with no festival data yet (BS 2084 until its calendar is approved)
  // promises only what the page has: every day's English date.
  if (lang === "en") {
    return {
      title: `${info.nameEn} ${year} Calendar (${span}) | Nepali Patro`,
      description: hasEvents
        ? `${info.nameEn} ${year} BS (${span}) Nepali calendar with the tithi, festivals and public holidays of every day.`
        : `${info.nameEn} ${year} BS (${span}) Nepali calendar with the English date of every day.`,
    };
  }
  return {
    title: `${info.nameNe} ${year} को पात्रो (${span}) | ${info.nameEn} ${info.year}`,
    description: hasEvents
      ? `${info.nameNe} ${year} (${span}) को नेपाली पात्रो: हरेक दिनको तिथि, चाडपर्व र सार्वजनिक बिदा।`
      : `${info.nameNe} ${year} (${span}) को नेपाली पात्रो: हरेक दिनको अंग्रेजी मिति।`,
  };
}

/** /calendar/2083/09/07: "2083 Poush 7 in English date". */
export function dayMeta(range: RangeFile, bs: BSDate, ad: string, extra: string, lang: Locale): Meta {
  const bsText = formatBSDate(range, bs, lang);
  const adText = formatADDate(ad, lang);
  const weekday = weekdayName(weekdayOf(ad), lang);
  if (lang === "en") {
    return {
      title: `${bsText} in English Date: ${adText} | Nepali Patro`,
      description: `${bsText} BS is ${weekday}, ${adText} AD.${extra ? ` Tithi and festival: ${extra}.` : ""}`,
    };
  }
  return {
    title: `${bsText} को अंग्रेजी मिति: ${adText} | ${bs.year}/${pad2(bs.month)}/${pad2(bs.day)} in English`,
    description: `बि.सं. ${bsText}, ${weekday}, ई.सं. ${adText} हो।${extra ? ` ${extra}।` : ""}`,
  };
}

/** /calendar/2083: the whole year. */
export function yearMeta(year: number, lang: Locale, hasEvents: boolean): Meta {
  const y = numeral(year, lang);
  if (lang === "en") {
    return hasEvents
      ? {
          title: `Nepali Calendar ${y} BS – All Months, Festivals & Holidays | Nepali Patro`,
          description: `Nepali calendar ${y} BS: all twelve months, with festivals and public holidays.`,
        }
      : {
          title: `Nepali Calendar ${y} BS – All 12 Months with English Dates | Nepali Patro`,
          description: `Nepali calendar ${y} BS: all twelve months, with the English date of every day.`,
        };
  }
  return hasEvents
    ? {
        title: `नेपाली पात्रो ${y} | Nepali Calendar ${year} with Tithi and Holidays`,
        description: `बि.सं. ${y} को नेपाली पात्रो: बाह्रै महिना, चाडपर्व र सार्वजनिक बिदा।`,
      }
    : {
        title: `नेपाली पात्रो ${y} | Nepali Calendar ${year}, All 12 Months`,
        description: `बि.सं. ${y} को नेपाली पात्रो: बाह्रै महिना, हरेक दिनको अंग्रेजी मितिसहित।`,
      };
}

/** /calendar/converter: "nepali date converter", "bs to ad", "miti converter". */
export function converterMeta(range: RangeFile, lang: Locale): Meta {
  const first = numeral(range.first_year, lang);
  const last = numeral(range.last_year, lang);
  if (lang === "en") {
    return {
      title: "Nepali Date Converter: BS to AD and AD to BS | Nepali Patro",
      description: `Convert a Nepali date (Bikram Sambat) to an English date (AD), or back, for BS ${first} to ${last}. Every answer opens that day with its tithi and festivals.`,
    };
  }
  return {
    title: "मिति परिवर्तक: बि.सं. ↔ ई.सं. | Nepali Date Converter BS to AD",
    description: `नेपाली मिति (बि.सं.) लाई अंग्रेजी मिति (ई.सं.) मा, वा उल्टो, बदल्नुहोस्: बि.सं. ${first} देखि ${last} सम्म। हरेक उत्तरले त्यो दिनको तिथि र चाडपर्व देखाउँछ।`,
  };
}

/** /calendar/age: "nepali age calculator", "age calculator bs". */
export function ageMeta(lang: Locale): Meta {
  if (lang === "en") {
    return {
      title: "Nepali Age Calculator (BS): Age in Years, Months and Days | Nepali Patro",
      description:
        "Your age from a Bikram Sambat date of birth in years, months and days, the AD birth date, days to your next birthday, and days between two dates.",
    };
  }
  return {
    title: "उमेर गणना (बि.सं.): वर्ष, महिना र दिनमा | Nepali Age Calculator",
    description: "बि.सं. जन्म मितिबाट आजसम्मको उमेर वर्ष, महिना र दिनमा, ई.सं. जन्म मिति र अर्को जन्मदिनसम्मका दिन। दुई मितिबीचको फरक पनि।",
  };
}

/** /calendar/2083/holidays: "public holidays 2083", "sarkari bida 2083". */
export function holidaysMeta(year: number, count: number, adYears: string, lang: Locale): Meta {
  const y = numeral(year, lang);
  const n = numeral(count, lang);
  if (lang === "en") {
    return {
      title: `Public Holidays in Nepal ${y} BS (${adYears}): Full List | Nepali Patro`,
      description: `All ${n} public holidays of BS ${y} (${adYears}), with each date in BS and AD, the weekday, and who gets the day off.`,
    };
  }
  return {
    title: `सार्वजनिक बिदा ${y} | Public Holidays in Nepal ${year}/${String((year + 1) % 100).padStart(2, "0")}`,
    description: `बि.सं. ${y} (${adYears}) का सबै ${n} सार्वजनिक बिदा: बि.सं. र ई.सं. मिति, बार, र कसका लागि बिदा।`,
  };
}

/** /calendar/festivals/dashain: "dashain 2083 date", "dashain kahile". */
export function festivalMeta(
  name: string,
  part: string,
  year: number,
  bsText: string,
  adText: string,
  weekday: string,
  lang: Locale,
  /** The festival's English name, for the Nepali page's title. */
  nameEn = name,
): Meta {
  const y = numeral(year, lang);
  const adYear = adText.slice(-4);
  if (lang === "en") {
    return {
      title: `${name} ${y} (${adYear}) Date: ${bsText}, ${adText} | Nepali Patro`,
      description: `${name} ${y} BS: ${part} is on ${weekday}, ${adText} (${bsText}). All its days in BS and AD, days to go, and other years.`,
    };
  }
  return {
    title: `${name} ${y} कहिले? ${part}: ${bsText} | ${nameEn} ${year} Date`,
    description: `${name} ${y}: ${part} ${bsText}, ${weekday} (ई.सं. ${adText}) मा। कति दिन बाँकी, चाडका सबै दिनका मिति र अरू वर्षका मिति।`,
  };
}

/** Home › festivals › one festival. */
export const festivalCrumbs = (lang: Locale, slug: string, name: string, festivalsName: string): JsonLd =>
  trail(lang, [[brand[lang], "/"], [festivalsName, "/festivals"], [name, `/festivals/${slug}`]]);

/** The title suffix for the other pages. */
export const suffix = (lang: Locale) => ` | ${brand[lang]}`;

type JsonLd = Record<string, unknown>;

/** Home › year › month › day, for the pages under a year. */
export function breadcrumbs(lang: Locale, range: RangeFile, bs: { year: number; month?: number; day?: number }): JsonLd {
  const crumbs: [string, string][] = [[brand[lang], "/"], [numeral(bs.year, lang), `/${bs.year}`]];
  if (bs.month) {
    const names = lang === "en" ? range.month_names.en : range.month_names.ne;
    crumbs.push([`${names[bs.month - 1]} ${numeral(bs.year, lang)}`, `/${bs.year}/${pad2(bs.month)}`]);
    if (bs.day) {
      const day = { year: bs.year, month: bs.month, day: bs.day };
      crumbs.push([formatBSDate(range, day, lang), `/${bs.year}/${pad2(bs.month)}/${pad2(bs.day)}`]);
    }
  }
  return trail(lang, crumbs);
}

/** Home › a page of its own, such as the converter. */
export const pageCrumbs = (lang: Locale, name: string, path: string): JsonLd =>
  trail(lang, [[brand[lang], "/"], [name, path]]);

/** Home › year › its holiday list. */
export const holidayCrumbs = (lang: Locale, year: number, name: string): JsonLd =>
  trail(lang, [[brand[lang], "/"], [numeral(year, lang), `/${year}`], [name, `/${year}/holidays`]]);

function trail(lang: Locale, crumbs: [string, string][]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: SITE + pagePath(lang, path),
    })),
  };
}

/** The calendar as a free web app, on its home page. */
export function webApp(lang: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: lang === "en" ? "Nepali Patro – Nepali Calendar" : "नेपाली पात्रो",
    alternateName: lang === "en" ? ["Nepali Calendar", "नेपाली पात्रो"] : ["Nepali Patro", "Nepali Calendar"],
    url: SITE + pagePath(lang, "/"),
    inLanguage: lang === "en" ? "en" : "ne",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "NPR" },
  };
}

export interface Faq {
  q: string;
  a: string;
  /** The answer names the build day: hidden by scripts/today.ts once stale. */
  today?: boolean;
}

/** The home page's questions, answered in text a crawler can read. */
export function homeFaq(range: RangeFile, today: BSDate, ad: string, tithi: string | undefined, lang: Locale): Faq[] {
  const bs = formatBSDate(range, today, lang);
  const weekday = weekdayName(weekdayOf(ad), lang);
  const adText = formatADDate(ad, lang);
  const first = numeral(range.first_year, lang);
  const last = numeral(range.last_year, lang);
  if (lang === "en") {
    return [
      {
        today: true,
        q: "What is today's Nepali date (aaja ko miti)?",
        a: `Today is ${bs} BS, ${weekday}, which is ${adText} AD${tithi ? `. The tithi is ${tithi}` : ""}. The date follows Nepal time (UTC+5:45) wherever you are.`,
      },
      {
        q: "How do I convert a BS date to AD?",
        a: `Type a Bikram Sambat or a Gregorian date into the converter above. It covers BS ${first} to ${last}, and every day has its own page with both dates.`,
      },
      {
        q: "Where do the tithi, festivals and holidays come from?",
        a: "Tithi and festivals are those published by the Nepal Panchanga Nirnayak Samiti, passed through unchanged. Public holidays follow the Government of Nepal's official list for the year.",
      },
    ];
  }
  return [
    {
      today: true,
      q: "आजको नेपाली मिति कति हो?",
      a: `आज बि.सं. ${bs}, ${weekday} हो, अर्थात् ई.सं. ${adText}${tithi ? `। तिथि ${tithi}` : ""}। मिति जहाँ भए पनि नेपालको समय (UTC+५:४५) अनुसार देखाइन्छ।`,
    },
    {
      q: "बि.सं. मिति ई.सं.मा कसरी बदल्ने?",
      a: `माथिको मिति परिवर्तकमा बि.सं. वा ई.सं. मिति लेख्नुहोस्। बि.सं. ${first} देखि ${last} सम्मका मिति बदलिन्छन्, र हरेक दिनको दुवै मिति सहितको छुट्टै पेज छ।`,
    },
    {
      q: "तिथि, चाडपर्व र बिदा कहाँबाट आउँछन्?",
      a: "तिथि र चाडपर्व नेपाल पञ्चाङ्ग निर्णायक समितिले प्रकाशित गरे अनुसार, जस्ताको तस्तै राखिएका छन्। सार्वजनिक बिदा नेपाल सरकारको त्यस वर्षको आधिकारिक सूची अनुसार छन्।",
    },
  ];
}
