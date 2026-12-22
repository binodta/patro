/**
 * The site's language paths: Nepali at the root, English under /en
 * (.arch/0001 §3a). The strings themselves live in @patro/core, shared with
 * the app.
 */
import type { Locale } from "@patro/core";

export { dictionary, holidayNote, type Dictionary } from "@patro/core";

/** The path prefix for a language: "" for Nepali, "/en" for English. */
export function prefix(lang: Locale): string {
  return lang === "en" ? "/en" : "";
}

/** The same page in the other language. */
export function otherLangPath(lang: Locale, path: string): string {
  return lang === "en" ? path.replace(/^\/en/, "") || "/" : `/en${path === "/" ? "" : path}`;
}
