/**
 * The festivals list every client shows: the next festivals on or after a
 * day, in date order. Events files are passed in by a getter, because the web
 * reads them from disk at build time and the app has them bundled.
 */
import { daysBetween, eventFor, monthInfo, toAD, toBS, type BSDate, type CalendarDay, type EventsFile, type RangeFile } from "./calendar";
import { weekdayOf } from "./format";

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

/** One festival day of a month, with its weekday (Sunday 0). */
export interface MonthFestival extends DayView {
  weekday: number;
}

/**
 * The days of one BS month that carry a festival, in date order: the list
 * under each month's grid, so a reader sees the month's festivals and
 * holidays without opening every day. Empty when the month has no data.
 */
export function monthFestivals(
  range: RangeFile,
  eventsFor: (year: number) => EventsFile | undefined,
  year: number,
  month: number,
): MonthFestival[] {
  const info = monthInfo(range, year, month);
  const events = eventsFor(year);
  if (!info || !events) return [];
  const out: MonthFestival[] = [];
  for (let day = 1; day <= info.days; day++) {
    const bs = { year, month, day };
    const event = eventFor(events, bs);
    if (!event.festival) continue;
    out.push({ bs, ad: toAD(range, bs) as string, event, weekday: (info.firstWeekday + day - 1) % 7 });
  }
  return out;
}

/**
 * The next public holiday for everyone after the AD day `from`, or null when
 * the bundled years name none. In a year with no official list a Saturday's
 * red flag says nothing (.arch/0002), so it is passed over.
 */
export function nextHoliday(
  range: RangeFile,
  eventsFor: (year: number) => EventsFile | undefined,
  from: string,
): UpcomingFestival | null {
  const isHoliday = (f: UpcomingFestival) =>
    f.inDays > 0 && f.event.holiday === true && (weekdayOf(f.ad) !== 6 || eventsFor(f.bs.year)?.official_holidays === true);
  return upcomingFestivals(range, eventsFor, from, Infinity).find(isHoliday) ?? null;
}
