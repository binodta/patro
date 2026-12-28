/**
 * Widgets other sites can paste onto their pages (.arch/0019): today's
 * Nepali date, today's gold and silver price, a festival countdown and the
 * year's public holidays, each a small page at
 * /embed/<kind> that the site shows in an iframe. The code to paste puts a
 * plain, visible link to 400bc.com under the frame, on the site's own page,
 * named only "400bc.com": Google counts keyword-stuffed or hidden widget
 * links as spam, so the credit carries neither.
 */
import { SITE, calendarHref, type Locale } from "../site.ts";

export type WidgetKind = "date" | "gold" | "countdown" | "holidays";
export type WidgetTheme = "auto" | "light" | "dark";

export const WIDGET_KINDS: WidgetKind[] = ["date", "gold", "countdown", "holidays"];
export const WIDGET_THEMES: WidgetTheme[] = ["auto", "light", "dark"];

/** The frame's size: fits a sidebar, and grows to the width it is given. */
export const widgetSize: Record<WidgetKind, { width: number; height: number }> = {
  date: { width: 300, height: 160 },
  gold: { width: 300, height: 230 },
  countdown: { width: 300, height: 190 },
  holidays: { width: 320, height: 420 },
};

/**
 * The embed's own address, in its language: /embed/date, /embed/gold/en,
 * /embed/countdown/dashain. A countdown with no festival counts to the next
 * major festival, whichever it is.
 */
export const embedPath = (kind: WidgetKind, lang: Locale, festival = "") =>
  `/embed/${kind}${kind === "countdown" && festival ? `/${festival}` : ""}${lang === "en" ? "/en" : ""}`;

/** The frame's src: the embed with the theme, when one is chosen. */
export const embedSrc = (kind: WidgetKind, lang: Locale, theme: WidgetTheme, festival = "", site = SITE) =>
  site + embedPath(kind, lang, festival) + (theme === "auto" ? "" : `?theme=${theme}`);

/**
 * The page each widget's credit opens. The holiday list's is the year it was
 * copied in: that page stays, and names the next year's list.
 */
export function creditHref(kind: WidgetKind, lang: Locale, festival = "", year = 0): string {
  const en = lang === "en";
  switch (kind) {
    case "date":
      return SITE + calendarHref(lang);
    case "gold":
      return SITE + (en ? "/gold/en" : "/gold");
    case "countdown":
      return SITE + calendarHref(lang, festival ? `/festivals/${festival}` : "/festivals");
    case "holidays":
      if (!year) throw new Error("creditHref: the holiday list needs its year");
      return SITE + calendarHref(lang, `/${year}/holidays`);
  }
}

const words = {
  ne: {
    date: { title: "आजको नेपाली मिति", by: "नेपाली पात्रो:" },
    gold: { title: "आजको सुन चाँदीको भाउ", by: "सुनको भाउ:" },
    countdown: { title: "चाडपर्व आउन कति दिन बाँकी", by: "चाडपर्व काउन्टडाउन:" },
    holidays: { title: "सार्वजनिक बिदाको सूची", by: "सार्वजनिक बिदा:" },
  },
  en: {
    date: { title: "Today's Nepali date", by: "Nepali date by" },
    gold: { title: "Today's gold and silver price", by: "Gold price by" },
    countdown: { title: "Days to the festival", by: "Festival countdown by" },
    holidays: { title: "Public holidays in Nepal", by: "Public holidays by" },
  },
} satisfies Record<Locale, Record<WidgetKind, { title: string; by: string }>>;

/** The frame's title, which screen readers announce. */
export const widgetTitle = (kind: WidgetKind, lang: Locale) => words[lang][kind].title;

/**
 * The HTML to paste: the frame, lazy-loaded and with no access to the host
 * page beyond opening a link in a new tab, and the credit link under it.
 */
export function embedCode(kind: WidgetKind, lang: Locale, theme: WidgetTheme, opts: { festival?: string; year?: number } = {}): string {
  const { width, height } = widgetSize[kind];
  const w = words[lang][kind];
  return [
    `<div style="max-width:${width}px">`,
    `<iframe src="${embedSrc(kind, lang, theme, opts.festival)}" title="${w.title}" width="${width}" height="${height}" style="border:0;width:100%;height:${height}px" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`,
    `<p style="margin:4px 0 0;font:12px/1.4 sans-serif">${w.by} <a href="${creditHref(kind, lang, opts.festival, opts.year)}">400bc.com</a></p>`,
    `</div>`,
  ].join("\n");
}
