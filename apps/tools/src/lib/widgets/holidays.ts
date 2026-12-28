/**
 * The public holidays the holiday widget holds (.arch/0019): this BS year's
 * list, and next year's once its data is out, each row made at build time
 * from @patro/core's publicHolidays, the same list as the calendar's
 * /<year>/holidays page. Names are the published text, verbatim.
 */
import { formatADDate, monthInfo, numeral, publicHolidays, toAD, weekdayName, type EventsFile, type RangeFile } from "@patro/core";
import { calendarHref, type Locale } from "../site.ts";

export interface HolidayRow {
  ad: string;
  /** "बैशाख १" */
  date: string;
  /** "मङ्गलबार, अप्रिल १४" */
  detail: string;
  name: string;
  /** Who it is for, where it is not everyone ("Women"), else "". */
  scope: string;
}

export interface HolidayYear {
  year: number;
  yearText: string;
  /** The year's first and last AD days: the widget shows the year today is in. */
  first: string;
  last: string;
  href: string;
  rows: HolidayRow[];
}

/** The calendar's list of a year's holidays, in a language. */
export const holidaysHref = (year: number, lang: Locale) => calendarHref(lang, `/${year}/holidays`);

export function holidayYears(range: RangeFile, eventsOf: (year: number) => EventsFile | undefined, years: number[], lang: Locale): HolidayYear[] {
  const names = lang === "en" ? range.month_names.en : range.month_names.ne;
  const out: HolidayYear[] = [];
  for (const year of years) {
    const events = eventsOf(year);
    const last = monthInfo(range, year, 12);
    if (!events || !last) continue;
    const rows = publicHolidays(range, events, year, lang).map((h) => ({
      ad: h.ad,
      date: `${names[h.bs.month - 1]} ${numeral(h.bs.day, lang)}`,
      detail: `${weekdayName(h.weekday, lang)}, ${formatADDate(h.ad, lang)}`,
      name: h.name,
      scope: h.everyone ? "" : h.who,
    }));
    out.push({
      year,
      yearText: numeral(year, lang),
      first: toAD(range, { year, month: 1, day: 1 }) as string,
      last: toAD(range, { year, month: 12, day: last.days }) as string,
      href: holidaysHref(year, lang),
      rows,
    });
  }
  return out;
}
