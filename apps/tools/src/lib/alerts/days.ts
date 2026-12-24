/** How /alerts writes a day: in BS, by @patro/core's lookup over the months the page carries. */
import { isProvisional, toBS, type RangeFile } from "@patro/core";
import { adDate, digits } from "../format.ts";
import type { Locale } from "../site.ts";
import type { Fmt } from "./render.ts";

export function fmt(range: RangeFile, lang: Locale): Fmt {
  const names = lang === "en" ? range.month_names.en : range.month_names.ne;
  return {
    lang,
    // A day outside the months the page holds, or in a year whose calendar
    // is still provisional (BS 2085+), is written in AD: a warning's time
    // carries no room for the label a projected date needs.
    day: (iso) => {
      const bs = toBS(range, iso);
      return bs && !isProvisional(range, bs.year) ? `${names[bs.month - 1]} ${digits(String(bs.day), lang)}` : adDate(iso, lang);
    },
  };
}

/** The months around a BS year: last year's (warnings reach back a few months), this year's and next. */
export function near(range: RangeFile, year: number): RangeFile {
  const years = Object.fromEntries([year - 1, year, year + 1].filter((y) => range.years[y]).map((y) => [y, range.years[y]]));
  const held = Object.keys(years).map(Number);
  return { ...range, first_year: Math.min(...held), last_year: Math.max(...held), years };
}
