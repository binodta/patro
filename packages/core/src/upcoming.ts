/**
 * The festivals list every client shows: the next festivals on or after a
 * day, in date order. Events files are passed in by a getter, because the web
 * reads them from disk at build time and the app has them bundled.
 */
import { daysBetween, eventFor, monthInfo, toAD, toBS, type BSDate, type CalendarDay, type EventsFile, type RangeFile } from "./calendar";

export interface DayView {
  bs: BSDate;
  ad: string;
  event: CalendarDay;
}

export interface UpcomingFestival extends DayView {
  /** Whole days from `from`. */
  inDays: number;
}

/** Everything shown about one BS day, or null for a day that does not exist. */
export function dayView(range: RangeFile, eventsFor: (year: number) => EventsFile | undefined, bs: BSDate): DayView | null {
  const ad = toAD(range, bs);
  if (!ad) return null;
  return { bs, ad, event: eventFor(eventsFor(bs.year), bs) };
}

/** Up to `count` festivals on or after the AD day `from`. */
export function upcomingFestivals(
  range: RangeFile,
  eventsFor: (year: number) => EventsFile | undefined,
  from: string,
  count: number,
): UpcomingFestival[] {
  const out: UpcomingFestival[] = [];
  const start = toBS(range, from);
  if (!start) return out;
  for (let year = start.year; year <= range.last_year; year++) {
    const events = eventsFor(year);
    if (!events) continue;
    for (let month = 1; month <= 12; month++) {
      const info = monthInfo(range, year, month);
      if (!info) continue;
      for (let day = 1; day <= info.days; day++) {
        const event = eventFor(events, { year, month, day });
        if (!event.festival) continue;
        const ad = toAD(range, { year, month, day }) as string;
        const inDays = daysBetween(from, ad);
        if (inDays < 0) continue;
        out.push({ bs: { year, month, day }, ad, event, inDays });
        if (out.length === count) return out;
      }
    }
  }
  return out;
}
