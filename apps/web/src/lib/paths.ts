/**
 * The pre-rendered page set (.arch/0001 §3a): every month in the range, and
 * every day inside DAY_PAGES. Both languages use the same lists.
 */
import { monthInfo, type MonthInfo } from "@patro/core";
import { DAY_PAGES, eventYears, majorFestivals, pad2, range } from "./data";

export function monthPaths() {
  const out = [];
  for (let year = range.first_year; year <= range.last_year; year++) {
    for (let month = 1; month <= 12; month++) {
      out.push({ params: { year: String(year), month: pad2(month) }, props: { year, month } });
    }
  }
  return out;
}

export function yearPaths() {
  const out = [];
  for (let year = range.first_year; year <= range.last_year; year++) {
    out.push({ params: { year: String(year) }, props: { year } });
  }
  return out;
}

export function dayPaths() {
  const out = [];
  for (let year = DAY_PAGES.from; year <= DAY_PAGES.to; year++) {
    for (let month = 1; month <= 12; month++) {
      const { days } = monthInfo(range, year, month) as MonthInfo;
      for (let day = 1; day <= days; day++) {
        out.push({
          params: { year: String(year), month: pad2(month), day: pad2(day) },
          props: { year, month, day },
        });
      }
    }
  }
  return out;
}

/** A holiday list for every year with festival data. */
export function holidayPaths() {
  return eventYears.map((year) => ({ params: { year: String(year) }, props: { year } }));
}

/** A page for every major festival (festivals.json). */
export function festivalPaths() {
  return majorFestivals.map((festival) => ({ params: { slug: festival.slug }, props: { festival } }));
}
