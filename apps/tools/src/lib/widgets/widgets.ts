/**
 * Widgets other sites can paste onto their pages (.arch/0018): today's
 * Nepali date and today's gold and silver price, each a small page at
 * /embed/<kind> that the site shows in an iframe. The code to paste puts a
 * plain, visible link to 400bc.com under the frame, on the site's own page,
 * named only "400bc.com": Google counts keyword-stuffed or hidden widget
 * links as spam, so the credit carries neither.
 */
import { SITE, type Locale } from "../site.ts";

export type WidgetKind = "date" | "gold";
export type WidgetTheme = "auto" | "light" | "dark";

export const WIDGET_KINDS: WidgetKind[] = ["date", "gold"];
export const WIDGET_THEMES: WidgetTheme[] = ["auto", "light", "dark"];

/** The frame's size: fits a sidebar, and grows to the width it is given. */
export const widgetSize: Record<WidgetKind, { width: number; height: number }> = {
  date: { width: 300, height: 160 },
  gold: { width: 300, height: 230 },
};

/** The embed's own address, in its language: /embed/date, /embed/gold/en. */
export const embedPath = (kind: WidgetKind, lang: Locale) => `/embed/${kind}${lang === "en" ? "/en" : ""}`;

/** The frame's src: the embed with the theme, when one is chosen. */
export const embedSrc = (kind: WidgetKind, lang: Locale, theme: WidgetTheme, site = SITE) =>
  site + embedPath(kind, lang) + (theme === "auto" ? "" : `?theme=${theme}`);

/** The page each widget's credit and frame open. */
export const creditHref = (kind: WidgetKind, lang: Locale) =>
  SITE + (kind === "date" ? (lang === "en" ? "/calendar/en" : "/calendar") : lang === "en" ? "/gold/en" : "/gold");

const words = {
  ne: { date: { title: "आजको नेपाली मिति", by: "नेपाली पात्रो:" }, gold: { title: "आजको सुन चाँदीको भाउ", by: "सुनको भाउ:" } },
  en: { date: { title: "Today's Nepali date", by: "Nepali date by" }, gold: { title: "Today's gold and silver price", by: "Gold price by" } },
} satisfies Record<Locale, Record<WidgetKind, { title: string; by: string }>>;

/** The frame's title, which screen readers announce. */
export const widgetTitle = (kind: WidgetKind, lang: Locale) => words[lang][kind].title;

/**
 * The HTML to paste: the frame, lazy-loaded and with no access to the host
 * page beyond opening a link in a new tab, and the credit link under it.
 */
export function embedCode(kind: WidgetKind, lang: Locale, theme: WidgetTheme): string {
  const { width, height } = widgetSize[kind];
  const w = words[lang][kind];
  return [
    `<div style="max-width:${width}px">`,
    `<iframe src="${embedSrc(kind, lang, theme)}" title="${w.title}" width="${width}" height="${height}" style="border:0;width:100%;height:${height}px" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`,
    `<p style="margin:4px 0 0;font:12px/1.4 sans-serif">${w.by} <a href="${creditHref(kind, lang)}">400bc.com</a></p>`,
    `</div>`,
  ].join("\n");
}
