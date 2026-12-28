/**
 * The site's language paths: Nepali at /calendar, English under
 * /calendar/en (.arch/0001 §3a, .arch/0005). The strings themselves live in
 * @patro/core, shared with the app.
 */
import type { Locale } from "@patro/core";

export { dictionary, holidayNote, type Dictionary } from "@patro/core";

/** Where the calendar sits on 400bc.com; astro.config.mjs `base` must match. */
export const BASE = "/calendar";

/** Readers' tips, through Kamaucha Nepali: a plain link out (as apps/tools/src/lib/site.ts TIP). */
export const TIP = "https://kamaucha.me/binodta";

/** The path prefix for a language: "/calendar" for Nepali, "/calendar/en" for English. */
export function prefix(lang: Locale): string {
  return lang === "en" ? `${BASE}/en` : BASE;
}

/** A page's full path in a language, from its path without any prefix ("/", "/2083/09"). */
export function pagePath(lang: Locale, path: string): string {
  return prefix(lang) + (path === "/" ? "" : path);
}
