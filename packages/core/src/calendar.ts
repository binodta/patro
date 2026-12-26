/**
 * Bikram Sambat lookups over the data `cmd/patro-gen` writes.
 *
 * Nothing here knows a BS rule or holds a month-length table (.arch/0001 §3,
 * D2). Each month's AD start date and length come from `range.json`; a lookup
 * finds the month and counts days, which is plain date arithmetic. Every
 * function is checked against `data/golden/days.json`, the engine's own answer
 * for every day in the range.
 */

/** `range.json`, as `cmd/patro-gen` writes it. */
export interface RangeFile {
  schema: number;
  first_year: number;
  last_year: number;
  provisional_from: number;
  month_names: { ne: string[]; en: string[] };
  years: Record<string, RangeMonth[]>;
}

export interface RangeMonth {
  m: number;
  /** The month's first day, `YYYY-MM-DD`. */
  start_ad: string;
  days: number;
}

/** `events/<year>.json`, keyed `"<month>-<day>"`. The strings are verbatim. */
export interface EventsFile {
  schema: number;
  year: number;
  /** True when `holiday` comes from the government's list, so it is exact on
   * Saturdays too (.arch/0002). */
  official_holidays?: boolean;
  days: Record<string, CalendarDay>;
  /** The names of the Tibetan years the days fall in, keyed by number. */
  tibetan_years?: Record<string, TibetanYear>;
}

/** Who a partial public holiday is a day off for. */
export type HolidayScope = "valley" | "women" | "community" | "region" | "education" | "disability";

export interface CalendarDay {
  tithi?: string;
  festival?: string;
  /** A public holiday for everyone. Without an official list for the year it
   * is the source's red-day flag, which is also set on every Saturday. */
  holiday?: boolean;
  /** Set on a partial holiday in an official list. */
  holiday_scope?: HolidayScope;
  /** A weekly day off besides Saturday: Sundays from 2082-12-23, when
   * government offices, public bodies and schools close. Red, but not a
   * public holiday. */
  day_off?: boolean;
  /** The day's Tibetan date, Phugpa version (.arch/0017): year number, month,
   * day; lm on the first of two months sharing a number, ld on the first of
   * two days. */
  tibetan?: TibetanDay;
  /** The day's Nepal Sambat date: the published tithi renamed (.arch/0017). */
  ns?: NepalSambatDay;
}

/** y the year, m 1 कछला to 12 कौला, a on the leap month अनला (m is the month
 * after it), t the tithi: 1-15 waxing (15 the full moon), 16-30 waning (30
 * the new moon). */
export interface NepalSambatDay {
  y: number;
  m: number;
  a?: boolean;
  t: number;
}

export interface TibetanDay {
  y: number;
  m: number;
  d: number;
  lm?: boolean;
  ld?: boolean;
}

/** A name in the sixty cycle, a Tibetan year's or month's. */
export interface TibetanName {
  element: "wood" | "fire" | "earth" | "iron" | "water";
  gender: "male" | "female";
  animal: "mouse" | "ox" | "tiger" | "rabbit" | "dragon" | "snake" | "horse" | "sheep" | "monkey" | "bird" | "dog" | "pig";
}

/** A Tibetan year's name, and its twelve months' (a leap month shares its
 * number's). */
export interface TibetanYear extends TibetanName {
  months?: TibetanName[];
}

/**
 * Whether a day is printed red: a public holiday, a Saturday, or a weekly day
 * off (`day_off`). Every surface asks this, so they all agree.
 */
export function isRedDay(event: CalendarDay, weekday: number): boolean {
  return event.holiday === true || weekday === 6 || event.day_off === true;
}

/** A Bikram Sambat date. */
export interface BSDate {
  year: number;
  month: number; // 1-12, Baishakh through Chaitra.
  day: number;
}

/** One BS month, with what a grid needs to lay it out. */
export interface MonthInfo {
  year: number;
  month: number;
  days: number;
  startAD: string;
  /** The weekday of day 1, 0 = Sunday. */
  firstWeekday: number;
  provisional: boolean;
  nameNe: string;
  nameEn: string;
}

const DAY_MS = 86_400_000;

/** Nepal is a fixed +05:45 with no daylight saving. */
const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60_000;

/** Days since 1970-01-01 for a `YYYY-MM-DD` day. */
function dayNumber(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / DAY_MS;
}

function dayString(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The calendar day in Nepal for an instant, `YYYY-MM-DD`. "Today" is always
 * the Nepal day, for every reader (.arch/0001 §3): an instant after 18:15 UTC
 * is already tomorrow.
 */
export function nepalDay(instant: Date | number): string {
  return new Date(Number(instant) + NEPAL_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * The instant (ms) the next Nepal day starts: 18:15 UTC. A client that stays
 * open sets a timer for it, so "today" turns over at Nepal midnight wherever
 * the reader is.
 */
export function nextNepalMidnight(instant: Date | number): number {
  const ms = typeof instant === "number" ? instant : instant.getTime();
  return (Math.floor((ms + NEPAL_OFFSET_MS) / DAY_MS) + 1) * DAY_MS - NEPAL_OFFSET_MS;
}

/** Whether a BS year's month lengths are a projection, not yet published. */
export function isProvisional(range: RangeFile, year: number): boolean {
  return year >= range.provisional_from && year <= range.last_year;
}

/** The month's row in `range.json`, or undefined outside the range. */
function rangeMonth(range: RangeFile, year: number, month: number): RangeMonth | undefined {
  return range.years[String(year)]?.[month - 1];
}

/** A BS month's layout and names, or null when it is out of range. */
export function monthInfo(range: RangeFile, year: number, month: number): MonthInfo | null {
  const row = rangeMonth(range, year, month);
  if (!row) return null;
  return {
    year,
    month,
    days: row.days,
    startAD: row.start_ad,
    firstWeekday: new Date(`${row.start_ad}T00:00:00Z`).getUTCDay(),
    provisional: isProvisional(range, year),
    nameNe: range.month_names.ne[month - 1],
    nameEn: range.month_names.en[month - 1],
  };
}

/** The AD day of a BS date, `YYYY-MM-DD`, or null when the date is not real. */
export function toAD(range: RangeFile, date: BSDate): string | null {
  const row = rangeMonth(range, date.year, date.month);
  if (!row || !Number.isInteger(date.day) || date.day < 1 || date.day > row.days) return null;
  return dayString(dayNumber(row.start_ad) + date.day - 1);
}

/**
 * The BS date of an AD day (`YYYY-MM-DD`), or null outside the range.
 *
 * It finds the year whose Baishakh 1 is on or before the day, then walks its
 * twelve months: at most 99 + 12 steps, with no index to build or keep.
 */
export function toBS(range: RangeFile, adDay: string): BSDate | null {
  const target = dayNumber(adDay);
  if (Number.isNaN(target)) return null;
  for (let year = range.last_year; year >= range.first_year; year--) {
    const months = range.years[String(year)];
    if (!months || dayNumber(months[0].start_ad) > target) continue;
    for (let i = months.length - 1; i >= 0; i--) {
      const offset = target - dayNumber(months[i].start_ad);
      if (offset < 0) continue;
      if (offset >= months[i].days) return null; // past the last day of the range
      return { year, month: months[i].m, day: offset + 1 };
    }
  }
  return null;
}

/** Today's BS date in Nepal, or null if the clock is outside the range. */
export function todayBS(range: RangeFile, now: Date | number = Date.now()): BSDate | null {
  return toBS(range, nepalDay(now));
}

/** What the source printed for a BS day; an empty object when nothing. */
export function eventFor(events: EventsFile | undefined, date: BSDate): CalendarDay {
  if (!events || events.year !== date.year) return {};
  return events.days[`${date.month}-${date.day}`] ?? {};
}

/**
 * Which weekday columns of a month's grid are headed in red: Saturday, and
 * any weekday every one of whose days that month is a weekly day off (the
 * Sundays from 2082-12-23, .arch/0016). Indexed by weekday, Sunday 0.
 */
export function redWeekdays(info: MonthInfo, events: EventsFile | undefined): boolean[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    if (weekday === 6) return true;
    const first = 1 + ((weekday - info.firstWeekday + 7) % 7);
    if (first > info.days) return false;
    for (let day = first; day <= info.days; day += 7) {
      if (eventFor(events, { year: info.year, month: info.month, day }).day_off !== true) return false;
    }
    return true;
  });
}

/** Whole days from one AD day to another; positive when `to` is later. */
export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}
