/**
 * The time in Nepal (UTC+05:45) and where Nepalis work and study, from
 * fixed offsets and the daylight-saving rules of the US, the UK and EU,
 * and New South Wales, written out here: browsers' time zone data differ,
 * and this needs no more than these rules.
 */

export type Rule = "none" | "us" | "eu" | "au";

export interface Place {
  id: string;
  ne: string;
  en: string;
  /** Standard offset from UTC, in minutes. */
  offset: number;
  rule: Rule;
}

export const NEPAL_OFFSET = 345;

export const PLACES: Place[] = [
  { id: "qatar", ne: "कतार", en: "Qatar", offset: 180, rule: "none" },
  { id: "saudi", ne: "साउदी अरब", en: "Saudi Arabia", offset: 180, rule: "none" },
  { id: "kuwait", ne: "कुवेत", en: "Kuwait", offset: 180, rule: "none" },
  { id: "uae", ne: "युएई (दुबई)", en: "UAE (Dubai)", offset: 240, rule: "none" },
  { id: "oman", ne: "ओमान", en: "Oman", offset: 240, rule: "none" },
  { id: "india", ne: "भारत", en: "India", offset: 330, rule: "none" },
  { id: "malaysia", ne: "मलेसिया", en: "Malaysia", offset: 480, rule: "none" },
  { id: "korea", ne: "दक्षिण कोरिया", en: "South Korea", offset: 540, rule: "none" },
  { id: "japan", ne: "जापान", en: "Japan", offset: 540, rule: "none" },
  { id: "sydney", ne: "सिड्नी", en: "Sydney", offset: 600, rule: "au" },
  { id: "uk", ne: "बेलायत (लन्डन)", en: "UK (London)", offset: 0, rule: "eu" },
  { id: "newyork", ne: "न्युयोर्क", en: "New York", offset: -300, rule: "us" },
  { id: "texas", ne: "टेक्सास", en: "Texas", offset: -360, rule: "us" },
  { id: "california", ne: "क्यालिफोर्निया", en: "California", offset: -480, rule: "us" },
];

/** The UTC instant (ms) of the nth Sunday (n = -1: the last) of a month, at a UTC hour. */
function sunday(year: number, month: number, n: number, utcHour: number): number {
  if (n > 0) {
    const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
    return Date.UTC(year, month, 1 + ((7 - first) % 7) + (n - 1) * 7, utcHour);
  }
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  return Date.UTC(year, month, lastDay.getUTCDate() - lastDay.getUTCDay(), utcHour);
}

/** Whether daylight saving is on at a UTC instant, under a place's rule. */
export function isSummer(place: Place, utc: number): boolean {
  const year = new Date(utc).getUTCFullYear();
  const std = place.offset / 60;
  switch (place.rule) {
    case "us": // 2nd Sunday of March, 02:00 local, to 1st Sunday of November, 02:00 local
      return utc >= sunday(year, 2, 2, 2 - std) && utc < sunday(year, 10, 1, 1 - std);
    case "eu": // last Sunday of March to last Sunday of October, 01:00 UTC
      return utc >= sunday(year, 2, -1, 1) && utc < sunday(year, 9, -1, 1);
    case "au": // NSW: 1st Sunday of October, 02:00 local, to 1st Sunday of April, 03:00 local (16:00 UTC the day before)
      return utc < sunday(year, 3, 1, -std + 3 - 1) || utc >= sunday(year, 9, 1, 2 - std);
    default:
      return false;
  }
}

/** A place's offset from UTC, in minutes, at a UTC instant. */
export const offsetAt = (place: Place, utc: number) => place.offset + (isSummer(place, utc) ? 60 : 0);

/** The wall-clock time at an offset: hours and minutes, and the day relative to Nepal's (-1, 0, 1). */
export function clockAt(utc: number, offset: number): { h: number; m: number; dayShift: number } {
  const local = new Date(utc + offset * 60_000);
  const nepal = new Date(utc + NEPAL_OFFSET * 60_000);
  const day = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return { h: local.getUTCHours(), m: local.getUTCMinutes(), dayShift: Math.round((day(local) - day(nepal)) / 86_400_000) };
}

/** "−2:45", "+3:15": the difference from Nepal. */
export function difference(offset: number): string {
  const diff = offset - NEPAL_OFFSET;
  const a = Math.abs(diff);
  return `${diff < 0 ? "−" : "+"}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
}
