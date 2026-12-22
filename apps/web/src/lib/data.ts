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
  dayView as coreDayView,
  nepalDay,
  toAD,
  toBS,
  upcomingFestivals as coreUpcoming,
  type BSDate,
  type DayView,
  type EventsFile,
  type RangeFile,
  type UpcomingFestival,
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

export type { DayView, UpcomingFestival } from "@patro/core";

/** Everything a page shows about one BS day, or null for a day that does not exist. */
export function dayView(bs: BSDate): DayView | null {
  return coreDayView(range, eventsFor, bs);
}

/** The next festivals on or after an AD day, in date order. The page script
 * recomputes the countdowns in the browser. */
export function upcomingFestivals(from: string, count: number): UpcomingFestival[] {
  return coreUpcoming(range, eventsFor, from, count);
}

/** "2083" + "9" → "09": the zero-padded path segment. */
export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** festivals.json: the major festivals and each part's day per year (.arch/0006). */
export interface MajorFestival {
  slug: string;
  en: string;
  ne: string;
  /** The part that dates the festival, such as Dashain's tika. */
  main: number;
  parts: { en: string; ne: string }[];
  /** Per BS year, each part's [month, day], or null where the text names none. */
  years: Record<string, ([number, number] | null)[]>;
}

export const majorFestivals = readJSON<{ festivals: MajorFestival[] }>("festivals.json").festivals;

/** The year a festival page leads with: the next one from the build day, else the latest. */
export function featuredYear(f: MajorFestival): number {
  const years = Object.keys(f.years).map(Number).sort((a, b) => a - b);
  for (const year of years) {
    const [month, day] = f.years[year][f.main] as [number, number];
    if ((toAD(range, { year, month, day }) as string) >= builtDay) return year;
  }
  return years[years.length - 1];
}

/** The major festivals a BS day belongs to, for the link on its day page. */
export function festivalsOn(bs: BSDate): MajorFestival[] {
  return majorFestivals.filter((f) =>
    f.years[bs.year]?.some((d) => d !== null && d[0] === bs.month && d[1] === bs.day),
  );
}
