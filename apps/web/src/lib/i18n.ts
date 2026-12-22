/**
 * Every string the pages show, in both languages. Nepali is the default and
 * lives at the root; English lives under /en (.arch/0001 §3a).
 */
import type { CalendarDay, EventsFile, HolidayScope, Locale } from "@patro/core";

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
    navFestivals: "चाडपर्व",
    navSubscribe: "आफ्नो क्यालेन्डरमा",
    festivalsTitle: "चाडपर्व र बिदा",
    festivalsIntro: "आजदेखि यो पात्रोमा भएका सबै चाडपर्व। रातो मिति बिदा हो।",
    festivalsEnd: (year: string) => `बि.सं. ${year} पछिका चाडपर्व अझै उपलब्ध छैनन्।`,
    subscribeTitle: "नेपाली बिदा आफ्नो क्यालेन्डरमा",
    subscribeIntro:
      "एक पटक थप्नुहोस्, अनि बिदा र चाडपर्व तपाईंको फोन वा कम्प्युटरको क्यालेन्डरमा आफैँ देखिन्छन्। नयाँ वर्षका मिति आउँदा आफैँ थपिन्छन्।",
    holidaysFeed: "सार्वजनिक बिदा",
    holidaysFeedNote: "सबैका लागि हुने सार्वजनिक बिदा, सरकारले प्रकाशित गरेको सूचीबाट। कुनै ठाउँ वा समूहका लागि मात्र हुने बिदा चाडपर्वको क्यालेन्डरमा छन्।",
    festivalsFeed: "सबै चाडपर्व",
    festivalsFeedNote: "पात्रोमा छापिएका सबै चाडपर्व, जात्रा र दिवस।",
    addTo: "थप्नुहोस्",
    copyLink: "लिङ्क",
    howTo: "कसरी थप्ने",
    howGoogle: "Google Calendar: कम्प्युटरमा calendar.google.com खोल्नुहोस्, बायाँपट्टि “Other calendars” को + थिच्नुहोस्, “From URL” छान्नुहोस् र माथिको लिङ्क टाँस्नुहोस्।",
    howApple: "iPhone र Mac: माथिको “थप्नुहोस्” थिच्नुहोस्, अनि “Subscribe” छान्नुहोस्।",
    howOutlook: "Outlook: “Add calendar” मा “Subscribe from web” छान्नुहोस् र लिङ्क टाँस्नुहोस्।",
    yearTitle: (year: string) => `बि.सं. ${year}`,
    prevYear: "अघिल्लो वर्ष",
    nextYear: "अर्को वर्ष",
    notFoundTitle: "यो पृष्ठ भेटिएन",
    notFoundBody: "ठेगाना जाँच्नुहोस्, वा आजको पात्रो हेर्नुहोस्।",
    seeMonth: "पूरा महिना हेर्नुहोस्",
    holidayScope: {
      valley: "काठमाडौं उपत्यकामा मात्र बिदा",
      women: "महिलाका लागि मात्र बिदा",
      community: "सम्बन्धित समुदायका लागि मात्र बिदा",
      region: "केही जिल्लामा मात्र बिदा",
      education: "शैक्षिक संस्थामा मात्र बिदा",
      disability: "अपाङ्गता भएका व्यक्तिका लागि मात्र बिदा",
    } satisfies Record<HolidayScope, string>,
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
    navFestivals: "Festivals",
    navSubscribe: "Add to your calendar",
    festivalsTitle: "Festivals and holidays",
    festivalsIntro: "Every festival in this calendar from today on. Dates in red are holidays.",
    festivalsEnd: (year: string) => `Festivals after BS ${year} are not available yet.`,
    subscribeTitle: "Nepali holidays in your own calendar",
    subscribeIntro:
      "Add it once, and holidays and festivals show up in the calendar on your phone or computer. Each new year's dates appear on their own once they are published.",
    holidaysFeed: "Public holidays",
    holidaysFeedNote: "Days off for everyone, from the government's published list. Holidays for some places or groups only are in the festivals calendar.",
    festivalsFeed: "All festivals",
    festivalsFeedNote: "Every festival, jatra and observance the patro prints.",
    addTo: "Add",
    copyLink: "Link",
    howTo: "How to add it",
    howGoogle: "Google Calendar: on a computer, open calendar.google.com, press + next to “Other calendars”, choose “From URL” and paste the link above.",
    howApple: "iPhone and Mac: press “Add” above, then choose “Subscribe”.",
    howOutlook: "Outlook: in “Add calendar”, choose “Subscribe from web” and paste the link.",
    yearTitle: (year: string) => `BS ${year}`,
    prevYear: "Previous year",
    nextYear: "Next year",
    notFoundTitle: "This page doesn't exist",
    notFoundBody: "Check the address, or go to today's calendar.",
    seeMonth: "See the whole month",
    holidayScope: {
      valley: "Holiday in Kathmandu Valley only",
      women: "Holiday for women only",
      community: "Holiday for the community concerned only",
      region: "Holiday in some districts only",
      education: "Holiday for schools and colleges only",
      disability: "Holiday for people with disabilities only",
    } satisfies Record<HolidayScope, string>,
  },
} satisfies Record<Locale, unknown>;

export type Dictionary = (typeof dictionary)["ne"];

/**
 * What to say about a day's holiday status, or "" when there is nothing to
 * add. A Saturday is a day off anyway, so it is called a public holiday only
 * when the year's list is official and can tell (.arch/0002).
 */
export function holidayNote(
  event: CalendarDay,
  weekday: number,
  events: EventsFile | undefined,
  lang: Locale,
): string {
  const t = dictionary[lang];
  if (event.holiday && (weekday !== 6 || events?.official_holidays)) return t.holiday;
  return event.holiday_scope ? t.holidayScope[event.holiday_scope] : "";
}

/** The path prefix for a language: "" for Nepali, "/en" for English. */
export function prefix(lang: Locale): string {
  return lang === "en" ? "/en" : "";
}

/** The same page in the other language. */
export function otherLangPath(lang: Locale, path: string): string {
  return lang === "en" ? path.replace(/^\/en/, "") || "/" : `/en${path === "/" ? "" : path}`;
}
