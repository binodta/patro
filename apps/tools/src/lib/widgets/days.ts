/** The days the date widget holds (.arch/0019), made at build time over @patro/core. */
import { eventFor, formatADDate, isRedDay, monthInfo, numeral, toBS, weekdayName, weekdayOf, type EventsFile, type RangeFile } from "@patro/core";
import type { Locale } from "../site.ts";

/** One day as the date widget shows it, every string made at build time. */
export interface WidgetDay {
  /** The AD day, YYYY-MM-DD: the key the widget looks today up by. */
  ad: string;
  day: string;
  month: string;
  year: string;
  weekday: string;
  adText: string;
  /** Published text, passed through verbatim (Nepali on both pages). */
  tithi?: string;
  festival?: string;
  red: boolean;
  provisional: boolean;
}

const addDays = (ad: string, n: number) => new Date(Date.parse(`${ad}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * The days a date widget holds: `count` days from `from`, so a copy of the
 * page stays right for that long without a rebuild. Stops at the range's end.
 */
export function widgetDays(range: RangeFile, eventsOf: (year: number) => EventsFile | undefined, from: string, count: number, lang: Locale): WidgetDay[] {
  const out: WidgetDay[] = [];
  for (let i = 0; i < count; i++) {
    const ad = addDays(from, i);
    const bs = toBS(range, ad);
    const info = bs && monthInfo(range, bs.year, bs.month);
    if (!bs || !info) break;
    const event = eventFor(eventsOf(bs.year), bs);
    const weekday = weekdayOf(ad);
    out.push({
      ad,
      day: numeral(bs.day, lang),
      month: lang === "en" ? info.nameEn : info.nameNe,
      year: numeral(bs.year, lang),
      weekday: weekdayName(weekday, lang),
      adText: formatADDate(ad, lang),
      ...(event.tithi ? { tithi: event.tithi } : {}),
      ...(event.festival ? { festival: event.festival } : {}),
      red: isRedDay(event, weekday),
      provisional: info.provisional,
    });
  }
  return out;
}
