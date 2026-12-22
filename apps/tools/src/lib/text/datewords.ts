/** A BS date written out in words, as on certificates and letters. */
import { inWords } from "../words/words.ts";

const ORDINAL: Record<string, string> = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };

/** 7 → "seventh", 21 → "twenty-first", 30 → "thirtieth". */
export function ordinal(n: number): string {
  const words = inWords(n, "en");
  const m = words.match(/^(.*?)([a-z]+)$/) as RegExpMatchArray;
  const last = m[2];
  const ord = ORDINAL[last] ?? (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`);
  return m[1] + ord;
}

export interface DateParts {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
  /** The month's name in the page's language, and the weekday's if known. */
  monthName: string;
  weekday?: string;
}

export function dateInWords(d: DateParts, lang: "ne" | "en"): string {
  if (lang === "ne") {
    const s = `विक्रम संवत् ${inWords(d.year, "ne")} साल ${d.monthName} महिना ${inWords(d.day, "ne")} गते`;
    return d.weekday ? `${s}, ${d.weekday}` : s;
  }
  const s = `the ${ordinal(d.day)} of ${d.monthName}, ${inWords(d.year, "en")} BS`;
  return d.weekday ? `${d.weekday}, ${s}` : s.charAt(0).toUpperCase() + s.slice(1);
}
