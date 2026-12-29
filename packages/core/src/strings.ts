/**
 * Every string the clients show, in both languages: the web, and the app
 * from Phase 2. Nepali is the default. Kept here so the two never word the
 * same thing differently.
 */
import type { CalendarDay, EventsFile, HolidayScope, TibetanName } from "./calendar";
import { numeral, type Locale } from "./format";

export const dictionary = {
  ne: {
    siteName: "पात्रो",
    tagline: "नेपाली पात्रो: तिथि, चाडपर्व र सार्वजनिक बिदा",
    today: "आज",
    todayFailed: "आजको मिति लोड भएन। इन्टरनेट जाँचेर पाना फेरि खोल्नुहोस्।",
    tomorrow: "भोलि",
    inDays: (n: string) => `${n} दिनमा`,
    holiday: "सार्वजनिक बिदा",
    redDay: "बिदा",
    upcoming: "आउँदा चाडपर्व",
    monthFestivals: (month: string) => `${month}का चाडपर्व र बिदा`,
    prevMonth: "अघिल्लो महिना",
    nextMonth: "अर्को महिना",
    backToToday: "आजमा फर्कनुहोस्",
    thisMonth: "यो महिना",
    provisional:
      "यो वर्षको पात्रो अझै प्रकाशित भएको छैन। मितिहरू अनुमानित हुन्।",
    /** A year with no festival data. `coming`: after the last year that has it, so it is still to be published. */
    noEvents: (year: string, coming: boolean) =>
      coming
        ? `बि.सं. ${year} का चाडपर्व, तिथि र सार्वजनिक बिदा नेपाल पञ्चाङ्ग निर्णायक विकास समितिले त्यस वर्षको पात्रो स्वीकृत गरेपछि थपिनेछन्।`
        : `यो पात्रोमा बि.सं. ${year} का चाडपर्व र तिथि छैनन्।`,
    switchLang: "English",
    darkTheme: "गाढा रङ",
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
    navSaait: "विवाह र व्रतबन्ध साइत",
    navSubscribe: "आफ्नो क्यालेन्डरमा",
    navHome: "400bc.com गृहपृष्ठ",
    navPrivacy: "गोपनीयता",
    navSupport: "400bc लाई साथ दिनुहोस्",
    navWidgets: "वेबसाइटका लागि विजेट",
    /** The Android app's closed test on Google Play (apps/web's footer). */
    navApp: "एन्ड्रोइड एप (परीक्षण)",
    navConvert: "मिति परिवर्तक",
    share: "सेयर",
    copyPageLink: "लिङ्क कपी",
    copied: "कपी भयो",
    navAge: "उमेर गणना",
    navHolidays: (year: string) => `सार्वजनिक बिदा ${year}`,
    ageTitle: "उमेर गणना",
    ageIntro: "बि.सं. जन्म मिति लेख्नुहोस्: आजसम्मको उमेर वर्ष, महिना र दिनमा आउँछ।",
    birthDate: "जन्म मिति (बि.सं.)",
    span: (y: string, m: string, d: string) => `${y} वर्ष ${m} महिना ${d} दिन`,
    bornOn: (ad: string, weekday: string) => `जन्म: ई.सं. ${ad}, ${weekday}`,
    totalDays: (n: string) => `जम्मा ${n} दिन`,
    nextBirthday: (date: string, when: string) => `अर्को जन्मदिन: ${date}, ${when}`,
    afterToday: "यो मिति आजभन्दा पछिको हो।",
    betweenTitle: "दुई मितिबीचको फरक",
    fromDate: "देखि",
    toDate: "सम्म",
    holidaysOfficial: "नेपाल सरकारको त्यस वर्षको आधिकारिक सूची अनुसार। शनिबार यसमा गनिएका छैनन्।",
    holidaysSunday: "२०८२ चैत २३ देखि सरकारी कार्यालय र शिक्षण संस्थामा आइतबार पनि बिदा हुन्छ। निजी कार्यालय र केही स्थानीय तह भने आइतबार खुल्छन्।",
    dayOff: "सरकारी कार्यालय र शिक्षण संस्था बिदा",
    tibetan: (year: string, month: string, day: string) => `तिब्बती (फुग्पा) ${year}: ${month} ${day} गते`,
    tibetanYear: (name: string) => `${name} वर्ष`,
    tibetanMonthName: (name: string) => `${name} महिना`,
    tibetanMonth: (n: string, leap: boolean) => `${leap ? "अधिक " : ""}${n} महिना`,
    tibetanLeapDay: "अधिक दिन",
    tibetanShort: (year: string, month: string, day: string) => `तिब्बती ${year}: ${month} ${day} गते`,
    otherCalendars: "अरू पात्रो",
    otherCalendarsTitle: "यो दिन अरू पात्रोमा",
    otherCalendarsHint: "मुख्य पृष्ठमा कुन देखाउने, छान्नुहोस्।",
    calendarNone: "नदेखाउने",
    calendarNoneDetail: "नेपाली पात्रो मात्र",
    nepalSambatName: "नेपाल संवत्",
    tibetanName: "तिब्बती पात्रो (फुग्पा)",
    tibetanNote: "तिब्बती पञ्चाङ्गको मिति। नेपालको ग्याल्पो ल्होसार कहिलेकाहीँ एक महिना पछि पर्छ।",
    close: "बन्द गर्नुहोस्",
    nsEra: "ने.सं.",
    nsMonths: ["कछला", "थिंला", "पोहेला", "सिला", "चिला", "चौला", "बछला", "तछला", "दिला", "गुंला", "यंला", "कौला"],
    nsLeap: "अनला",
    nsHalves: ["थ्व", "गा"],
    nsTithis: ["पारु", "द्वितीया", "तृतीया", "चौथी", "पञ्चमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी", "पुन्हि", "आमाइ"],
    tibetanElements: { wood: "काठ", fire: "आगो", earth: "माटो", iron: "फलाम", water: "पानी" },
    tibetanAnimals: {
      mouse: "मुसा", ox: "गोरु", tiger: "बाघ", rabbit: "खरायो", dragon: "ड्रागन", snake: "सर्प",
      horse: "घोडा", sheep: "भेडा", monkey: "बाँदर", bird: "चरा", dog: "कुकुर", pig: "सुँगुर",
    },
    holidaysFallback: "यो वर्षको आधिकारिक सूची यहाँ छैन: पात्रोमा बिदा भनिएका दिन मात्र। शनिबार गनिएका छैनन्।",
    holidayCount: (n: string) => `${n} दिन`,
    holidayEveryone: "सबैका लागि",
    holidayDate: "मिति",
    holidayName: "पर्व",
    holidayWho: "कसका लागि",
    majorFestivals: "मुख्य चाडपर्व",
    festivalDays: (name: string) => `${name}का दिनहरू`,
    festivalYears: (name: string) => `अरू वर्षमा ${name}`,
    festivalMore: (name: string) => `${name}: सबै मिति`,
    festivalYear: "वर्ष",
    festivalPart: "दिन",
    festivalText: "पात्रोमा",
    festivalNotNamed: "यस वर्षको पात्रोमा उल्लेख छैन",
    festivalSource: "मितिहरू प्रकाशित पात्रोबाट। हरेक दिनको पाठ पात्रोमा छापिए जस्तै राखिएको छ।",
    festivalsTitle: "चाडपर्व र बिदा",
    festivalCountdown: (name: string) => `${name} आउन कति दिन बाँकी?`,
    daysLeft: "दिन बाँकी",
    embedCountdown: "यो काउन्टडाउन आफ्नो वेबसाइटमा राख्नुहोस्",
    embedHolidays: "यो बिदाको सूची आफ्नो वेबसाइटमा राख्नुहोस्",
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
    offlineTitle: "इन्टरनेट छैन",
    offlineBody: "यो पेज अहिलेसम्म यो उपकरणमा सेभ भएको छैन। इन्टरनेट जोडेर फेरि खोल्नुहोस्, वा आजको पात्रो हेर्नुहोस्।",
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
    todayFailed: "Today's date did not load. Check your connection and reload the page.",
    tomorrow: "Tomorrow",
    inDays: (n: string) => `in ${n} days`,
    holiday: "Public holiday",
    redDay: "Holiday",
    upcoming: "Coming up",
    monthFestivals: (month: string) => `Festivals and holidays in ${month}`,
    prevMonth: "Previous month",
    nextMonth: "Next month",
    backToToday: "Back to today",
    thisMonth: "This month",
    provisional:
      "This year's calendar is not published yet. Dates are projected.",
    noEvents: (year: string, coming: boolean) =>
      coming
        ? `BS ${year}'s festivals, tithi and public holidays will be added once the Nepal Panchanga Nirnayak Samiti approves the year's calendar.`
        : `This calendar has no festivals or tithi for BS ${year}.`,
    switchLang: "नेपाली",
    darkTheme: "Dark theme",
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
    navSaait: "Wedding saait",
    navSubscribe: "Add to your calendar",
    navHome: "400bc.com home",
    navPrivacy: "Privacy",
    navSupport: "Support 400bc",
    navWidgets: "Widgets for your website",
    /** The Android app's closed test on Google Play (apps/web's footer). */
    navApp: "Android app (test)",
    navConvert: "Date converter",
    share: "Share",
    copyPageLink: "Copy link",
    copied: "Copied",
    navAge: "Age calculator",
    navHolidays: (year: string) => `Public holidays ${year}`,
    ageTitle: "Age calculator",
    ageIntro: "Enter a date of birth in Bikram Sambat to see the age today in years, months and days.",
    birthDate: "Date of birth (BS)",
    span: (y: string, m: string, d: string) => `${y} years, ${m} months, ${d} days`,
    bornOn: (ad: string, weekday: string) => `Born ${weekday}, ${ad} AD`,
    totalDays: (n: string) => `${n} days in all`,
    nextBirthday: (date: string, when: string) => `Next birthday: ${date}, ${when}`,
    afterToday: "This date is after today.",
    betweenTitle: "Days between two dates",
    fromDate: "From",
    toDate: "To",
    holidaysOfficial: "From the Government of Nepal's official list for the year. Saturdays are not listed.",
    holidaysSunday: "Since Chaitra 23, 2082 (April 6, 2026) government offices and schools are also closed on Sundays. Private offices and some local governments still open.",
    dayOff: "Government offices and schools closed",
    tibetan: (year: string, month: string, day: string) => `Tibetan (Phugpa) ${year}: ${month}, day ${day}`,
    tibetanYear: (name: string) => `${name} year`,
    tibetanMonthName: (name: string) => `${name} month`,
    tibetanMonth: (n: string, leap: boolean) => `${leap ? "leap " : ""}month ${n}`,
    tibetanLeapDay: "extra day",
    tibetanShort: (year: string, month: string, day: string) => `Tibetan ${year}: ${month}, day ${day}`,
    otherCalendars: "Other calendars",
    otherCalendarsTitle: "This day in other calendars",
    otherCalendarsHint: "Choose which to show on the main screen.",
    calendarNone: "None",
    calendarNoneDetail: "The Nepali calendar only",
    nepalSambatName: "Nepal Sambat",
    tibetanName: "Tibetan calendar (Phugpa)",
    tibetanNote: "The Tibetan almanac's date. Nepal's Gyalpo Lhosar sometimes falls a month later.",
    close: "Close",
    nsEra: "Nepal Sambat",
    nsMonths: ["Kachhala", "Thinla", "Pohela", "Silla", "Chilla", "Chaula", "Bachhala", "Tachhala", "Dilla", "Gunla", "Yanla", "Kaula"],
    nsLeap: "Anala",
    nsHalves: [" Thwa", " Ga"],
    nsTithis: ["Paru", "Dwitiya", "Tritiya", "Chauthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Punhi", "Amai"],
    tibetanElements: { wood: "Wood", fire: "Fire", earth: "Earth", iron: "Iron", water: "Water" },
    tibetanAnimals: {
      mouse: "Mouse", ox: "Ox", tiger: "Tiger", rabbit: "Rabbit", dragon: "Dragon", snake: "Snake",
      horse: "Horse", sheep: "Sheep", monkey: "Monkey", bird: "Bird", dog: "Dog", pig: "Pig",
    },
    holidaysFallback: "This year's official list is not on file: these are the days the published calendar marks as holidays. Saturdays are not listed.",
    holidayCount: (n: string) => `${n} days`,
    holidayEveryone: "Everyone",
    holidayDate: "Date",
    holidayName: "Occasion",
    holidayWho: "Who gets the day off",
    majorFestivals: "Major festivals",
    festivalDays: (name: string) => `The days of ${name}`,
    festivalYears: (name: string) => `${name} in other years`,
    festivalMore: (name: string) => `${name}: all dates`,
    festivalYear: "Year",
    festivalPart: "Day",
    festivalText: "In the calendar",
    festivalNotNamed: "Not named in this year's calendar",
    festivalSource: "Dates are from the published calendar. Each day's text is shown as published.",
    festivalsTitle: "Festivals and holidays",
    festivalCountdown: (name: string) => `How many days until ${name}?`,
    daysLeft: "days to go",
    embedCountdown: "Put this countdown on your website",
    embedHolidays: "Put this holiday list on your website",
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
    offlineTitle: "You're offline",
    offlineBody: "This page isn't saved on this device yet. Connect to the internet and open it again, or go to today's calendar.",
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
  if (event.day_off) return t.dayOff;
  return event.holiday_scope ? t.holidayScope[event.holiday_scope] : "";
}

/**
 * The day's Tibetan (Phugpa) date as one line, "" when the data has none
 * (.arch/0017): "Tibetan (Phugpa) 2153: month 11, day 18", "leap month 2" for a
 * leap month, and "extra day" after the first of two days that share a number.
 * short leaves out "(Phugpa)", for where the calendar is named nearby.
 */
export function tibetanLine(event: CalendarDay, lang: Locale, short = false): string {
  const tib = event.tibetan;
  if (!tib) return "";
  const t = dictionary[lang];
  const line = (short ? t.tibetanShort : t.tibetan)(numeral(tib.y, lang), t.tibetanMonth(numeral(tib.m, lang), tib.lm === true), numeral(tib.d, lang));
  return tib.ld ? `${line} (${t.tibetanLeapDay})` : line;
}

/** The Tibetan year's and month's names in the sixty cycle, each with its
 * gender as the almanacs mark it: "Fire Horse ♂ year · Earth Tiger ♂ month",
 * or "". */
export function tibetanNames(event: CalendarDay, events: EventsFile | undefined, lang: Locale): string {
  const tib = event.tibetan;
  const year = tib && events?.tibetan_years?.[String(tib.y)];
  if (!tib || !year) return "";
  const t = dictionary[lang];
  const name = (n: TibetanName) =>
    `${t.tibetanElements[n.element]} ${t.tibetanAnimals[n.animal]} ${n.gender === "male" ? "♂" : "♀"}`;
  const month = year.months?.[tib.m - 1];
  return [t.tibetanYear(name(year)), month && t.tibetanMonthName(name(month))].filter(Boolean).join(" · ");
}

/**
 * The day's Nepal Sambat date as one line, "" when the data has none
 * (.arch/0017): "ने.सं. ११४७ थिंलागा तृतीया", "Nepal Sambat 1147 Thinla Ga
 * Tritiya". The leap month is अनला, and the full and new moons are पुन्हि
 * and आमाइ.
 */
export function nepalSambatLine(event: CalendarDay, lang: Locale): string {
  const ns = event.ns;
  if (!ns) return "";
  const t = dictionary[lang];
  const month = ns.a ? t.nsLeap : t.nsMonths[ns.m - 1];
  const waning = ns.t > 15;
  const tithi = ns.t === 30 ? t.nsTithis[15] : t.nsTithis[(waning ? ns.t - 15 : ns.t) - 1];
  return `${t.nsEra} ${numeral(ns.y, lang)} ${month}${t.nsHalves[waning ? 1 : 0]} ${tithi}`;
}
