/**
 * Spans between two BS dates, for the age calculator: years, months and days
 * as the BS calendar counts them, the whole days, and the next birthday.
 * Plain arithmetic over range.json's month lengths, like the rest of core.
 */
import { daysBetween, monthInfo, toAD, type BSDate, type RangeFile } from "./calendar";

export interface BSSpan {
  years: number;
  months: number;
  days: number;
  /** Whole days from the first date to the second. */
  totalDays: number;
}

/**
 * From `from` to `to`, counted the way an age is: whole BS years, then whole
 * months, then days, borrowing the lengths of the months before `to`. Null
 * when a date is outside the range or `to` comes first.
 */
export function bsSpan(range: RangeFile, from: BSDate, to: BSDate): BSSpan | null {
  const fromAD = toAD(range, from);
  const toADDay = toAD(range, to);
  if (!fromAD || !toADDay) return null;
  const totalDays = daysBetween(fromAD, toADDay);
  if (totalDays < 0) return null;
  let years = to.year - from.year;
  let months = to.month - from.month;
  let days = to.day - from.day;
  let year = to.year;
  let month = to.month;
  while (days < 0) {
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
    const before = monthInfo(range, year, month);
    if (!before) return null;
    days += before.days;
    months -= 1;
  }
  while (months < 0) {
    months += 12;
    years -= 1;
  }
  return { years, months, days, totalDays };
}

/**
 * The next time `birth`'s month and day come round, today included, and the
 * days until it. A day the month does not have that year falls on its last.
 */
export function nextBirthday(range: RangeFile, birth: BSDate, today: BSDate): { bs: BSDate; days: number } | null {
  const todayAD = toAD(range, today);
  if (!todayAD) return null;
  for (const year of [today.year, today.year + 1]) {
    const info = monthInfo(range, year, birth.month);
    if (!info) return null;
    const bs = { year, month: birth.month, day: Math.min(birth.day, info.days) };
    const days = daysBetween(todayAD, toAD(range, bs) as string);
    if (days >= 0) return { bs, days };
  }
  return null;
}
