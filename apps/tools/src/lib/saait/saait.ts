/**
 * /saait: the published wedding and bratabandha days (.arch/0025), read from
 * data/saait.json at build time. The days are passed through as the year's
 * calendar prints them; this only groups them by month and looks up each
 * one's AD date and weekday in range.json.
 */
import type { BSDate } from "@patro/core";

/** A BS day's AD date (YYYY-MM-DD), or null: @patro/core's toAD over range.json. */
export type ToAD = (bs: BSDate) => string | null;

export type Kind = "marriage" | "bratabandha";
export const kinds: Kind[] = ["marriage", "bratabandha"];

export interface SaaitFile {
  schema: number;
  years: Record<string, Record<Kind, [number, number][]>>;
}

export interface SaaitDay {
  bs: BSDate;
  /** YYYY-MM-DD */
  ad: string;
  /** 0 = Sunday */
  weekday: number;
}

export interface SaaitMonth {
  month: number;
  days: SaaitDay[];
}

/** The BS years with published saait, newest first. */
export function saaitYears(file: SaaitFile): number[] {
  return Object.keys(file.years)
    .map(Number)
    .sort((a, b) => b - a);
}

/** One year's days of one kind, grouped by month, in date order. Throws on a day range.json cannot place. */
export function saaitMonths(file: SaaitFile, toAD: ToAD, year: number, kind: Kind): SaaitMonth[] {
  const days = file.years[String(year)]?.[kind];
  if (!days) throw new Error(`saait: no ${kind} list for ${year}`);
  const out: SaaitMonth[] = [];
  for (const [month, day] of days) {
    const bs = { year, month, day };
    const ad = toAD(bs);
    if (!ad) throw new Error(`saait: ${year}/${month}/${day} is not in range.json`);
    let last = out[out.length - 1];
    if (!last || last.month !== month) out.push((last = { month, days: [] }));
    last.days.push({ bs, ad, weekday: new Date(`${ad}T00:00:00Z`).getUTCDay() });
  }
  return out;
}

/** The months (1-12) of a year that have no saait of this kind. */
export function monthsWithout(months: SaaitMonth[]): number[] {
  const has = new Set(months.map((m) => m.month));
  return Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => !has.has(m));
}

/** The first day on or after `today` (YYYY-MM-DD), or null when the list is past. */
export function nextDay(months: SaaitMonth[], today: string): SaaitDay | null {
  for (const m of months) for (const d of m.days) if (d.ad >= today) return d;
  return null;
}

/**
 * The years the page lists, oldest first: this BS year while any of its days
 * is still ahead, then the next year once its calendar is out. A new year's
 * list arrives months before the year starts (BS 2084's around Magh 2083), so
 * the rest of this year, Falgun's weddings among them, stays on the page
 * beside it. With neither, the newest year, whose days have all passed.
 */
export function shownYears(file: SaaitFile, toAD: ToAD, todayYear: number, todayAD: string): number[] {
  const ahead = (year: number) =>
    kinds.some((k) => (file.years[String(year)]?.[k] ?? []).some(([month, day]) => (toAD({ year, month, day }) ?? "") >= todayAD));
  const out = [todayYear, todayYear + 1].filter((y) => file.years[String(y)] && (y > todayYear || ahead(y)));
  return out.length ? out : saaitYears(file).slice(0, 1);
}
