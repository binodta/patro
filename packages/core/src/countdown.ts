/**
 * The festival countdown's days (.arch/0019), from festivals.json (written
 * by the generator, festivals/major.go): one festival's main day in each
 * coming year, or every major festival's coming main day in date order, for
 * "the next festival". A client counts the days to the first one still
 * ahead in Nepal with plain date arithmetic.
 */
import { toAD, type RangeFile } from "./calendar";
import { formatADDate, formatBSDate, numeral, weekdayName, weekdayOf, type Locale } from "./format";

/** festivals.json: the major festivals and each part's day per year. */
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

/** One coming day as the countdown shows it, every string made at build time. */
export interface CountdownDay {
  /** The festival's slug: its page is /festivals/<slug>. */
  slug: string;
  /** The AD day, YYYY-MM-DD: what the widget counts to. */
  ad: string;
  /** "दशैं २०८३" */
  name: string;
  /** The main part's name where it differs from the festival's ("विजयादशमी"), else "". */
  part: string;
  /** "असोज ३०, २०८३ · शुक्रबार" */
  when: string;
  adText: string;
}

/** A festival's main days on or after `from` (YYYY-MM-DD), ascending. */
export function festivalDays(range: RangeFile, festival: MajorFestival, from: string, lang: Locale): CountdownDay[] {
  const en = lang === "en";
  const out: CountdownDay[] = [];
  for (const year of Object.keys(festival.years).map(Number).sort((a, b) => a - b)) {
    const d = festival.years[year][festival.main];
    if (!d) continue;
    const bs = { year, month: d[0], day: d[1] };
    const ad = toAD(range, bs);
    if (!ad || ad < from) continue;
    const name = en ? festival.en : festival.ne;
    const part = en ? festival.parts[festival.main].en : festival.parts[festival.main].ne;
    out.push({
      slug: festival.slug,
      ad,
      name: `${name} ${numeral(year, lang)}`,
      part: festival.parts.length > 1 && part !== name ? part : "",
      when: `${formatBSDate(range, bs, lang)} · ${weekdayName(weekdayOf(ad), lang)}`,
      adText: formatADDate(ad, lang),
    });
  }
  return out;
}

/** Every major festival's main days on or after `from`, in date order: the "next festival" widget. */
export function nextFestivalDays(range: RangeFile, festivals: MajorFestival[], from: string, lang: Locale, count = 24): CountdownDay[] {
  return festivals
    .flatMap((f) => festivalDays(range, f, from, lang))
    .sort((a, b) => (a.ad < b.ad ? -1 : a.ad > b.ad ? 1 : a.slug < b.slug ? -1 : 1))
    .slice(0, count);
}
