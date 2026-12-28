/**
 * What every page of 400bc.com's tools shares: the site, the two languages
 * and their paths. Nepali is each tool's default, at /<tool>; English is at
 * /<tool>/en (.arch/0008).
 */
export type Locale = "ne" | "en";

export const SITE = "https://400bc.com";

/** A page's path: href("land", "en", "/ropani-to-square-feet"). */
export const href = (tool: string, lang: Locale, path = "/") =>
  `/${tool}${lang === "en" ? "/en" : ""}${path === "/" ? "" : path}`;

/** The calendar is its own app (apps/web), at /calendar. */
export const calendarHref = (lang: Locale, path = "") => (lang === "en" ? "/calendar/en" : "/calendar") + path;

/** Readers' tips, through Kamaucha Nepali: a plain link out, nothing of theirs loaded here. */
export const TIP = "https://kamaucha.me/binodta";

/** 400bc.com's own home page, in each language. */
export const homeHref = (lang: Locale) => (lang === "en" ? "/en" : "/");

/** The strings of the frame around every tool. */
export const common = {
  ne: { switchLang: "English", calendar: "नेपाली पात्रो", tools: "अरू औजार", home: "सबै औजार", related: "यो पनि काम लाग्न सक्छ" },
  en: { switchLang: "नेपाली", calendar: "Nepali Patro (calendar)", tools: "More tools", home: "All tools", related: "You may also need" },
} satisfies Record<Locale, Record<string, string>>;
