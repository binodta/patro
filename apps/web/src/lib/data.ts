/**
 * Build-time access to the generated data in ../../data.
 *
 * Pages read it here while Astro renders them; nothing in this file reaches
 * the browser. The browser's only copy is public/data, which the
 * today-correction script fetches when a cached page has gone stale.
 */
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  daysBetween,
  eventFor,
  monthInfo,
  nepalDay,
  toBS,
  toAD,
  type BSDate,
  type CalendarDay,
  type EventsFile,
  type MonthInfo,
  type RangeFile,
} from "@patro/core";

// Resolved from the working directory, not import.meta.url: Astro bundles this
// module into dist/ before rendering, which would move a relative URL. Builds
// and dev both run in apps/web.
const DATA = new URL("../../data/", pathToFileURL(`${process.cwd()}/`));

function readJSON<T>(file: string): T {
  return JSON.parse(readFileSync(new URL(file, DATA), "utf8")) as T;
}

export const range = readJSON<RangeFile>("range.json");

const eventsCache = new Map<number, EventsFile | undefined>();

/** A year's events, or undefined for a year the festival data does not cover. */
export function eventsFor(year: number): EventsFile | undefined {
  if (!eventsCache.has(year)) {
    const file = new URL(`events/${year}.json`, DATA);
    eventsCache.set(year, existsSync(file) ? readJSON<EventsFile>(`events/${year}.json`) : undefined);
  }
  return eventsCache.get(year);
}

/** The years with festival data, ascending. */
export const eventYears: number[] = Object.keys(range.years)
  .map(Number)
  .filter((y) => eventsFor(y) !== undefined);

/** Day pages are pre-rendered for this window (.arch/0001 §3a). */
export const DAY_PAGES = { from: 2075, to: 2090 };

/** The Nepal day this build renders as "today". The daily rebuild moves it. */
export const builtDay = nepalDay(Date.now());

/** Today's BS date at build time. The range covers decades either side. */
export const today = toBS(range, builtDay) as BSDate;

export interface DayView {
  bs: BSDate;
  ad: string;
  event: CalendarDay;
}

/** Everything a page shows about one BS day, or null for a day that does not exist. */
export function dayView(bs: BSDate): DayView | null {
  const ad = toAD(range, bs);
  if (!ad) return null;
  return { bs, ad, event: eventFor(eventsFor(bs.year), bs) };
}

export interface UpcomingFestival extends DayView {
  /** Whole days from `from` at build time; the page script recomputes it. */
  inDays: number;
}

/** The next festivals on or after an AD day, in date order. */
export function upcomingFestivals(from: string, count: number): UpcomingFestival[] {
  const out: UpcomingFestival[] = [];
  const start = toBS(range, from);
  if (!start) return out;
  for (const year of eventYears.filter((y) => y >= start.year)) {
    for (let month = 1; month <= 12; month++) {
      const info = monthInfo(range, year, month) as MonthInfo;
      for (let day = 1; day <= info.days; day++) {
        const view = dayView({ year, month, day });
        if (!view?.event.festival) continue;
        const inDays = daysBetween(from, view.ad);
        if (inDays < 0) continue;
        out.push({ ...view, inDays });
        if (out.length === count) return out;
      }
    }
  }
  return out;
}

/** "2083" + "9" → "09": the zero-padded path segment. */
export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
