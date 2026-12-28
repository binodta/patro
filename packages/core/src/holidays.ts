/**
 * A year's public holidays as one list (.arch/0006): the /<year>/holidays
 * page and the holiday widget other sites embed (.arch/0019) both read it,
 * so the two never disagree. From the official list where the year has one
 * (.arch/0002), otherwise from the published calendar's holiday marks. The
 * names are the published festival text, verbatim.
 */
import { eventFor, monthInfo, toAD, type BSDate, type EventsFile, type RangeFile } from "./calendar";
import { weekdayOf, type Locale } from "./format";
import { dictionary, holidayNote } from "./strings";

export interface PublicHoliday {
  bs: BSDate;
  /** The AD day, YYYY-MM-DD. */
  ad: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  /** The published festival text, verbatim ("" where it names none). */
  name: string;
  /** Who it is a holiday for: everyone, or the scope the list gives. */
  who: string;
  /** True where it is a holiday for everyone. */
  everyone: boolean;
}

export function publicHolidays(range: RangeFile, events: EventsFile | undefined, year: number, lang: Locale): PublicHoliday[] {
  const t = dictionary[lang];
  const rows: PublicHoliday[] = [];
  for (let month = 1; month <= 12; month++) {
    const info = monthInfo(range, year, month);
    if (!info) return rows;
    for (let day = 1; day <= info.days; day++) {
      const bs = { year, month, day };
      const event = eventFor(events, bs);
      const ad = toAD(range, bs) as string;
      const weekday = weekdayOf(ad);
      const note = holidayNote(event, weekday, events, lang);
      // A Saturday is a day off anyway: listed only when the list names it.
      // A Sunday off is not a public holiday.
      if (!note || (weekday === 6 && !events?.official_holidays)) continue;
      if (event.day_off && !event.holiday && !event.holiday_scope) continue;
      rows.push({ bs, ad, weekday, name: event.festival ?? "", who: event.holiday ? t.holidayEveryone : note, everyone: !!event.holiday });
    }
  }
  return rows;
}
