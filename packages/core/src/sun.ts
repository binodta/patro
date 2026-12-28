/**
 * Sunrise and sunset for a Nepal city (.arch/0026), worked out on the
 * device: the NOAA "general solar position" formulas, with the Sun's centre
 * 0.833° below the horizon (refraction and the Sun's half-width), as almanacs
 * print it. Unlike the tithi this is plain geometry, not published data, and
 * it is labelled as worked out. Tested to within two minutes of a full
 * ephemeris over three years (fixtures/sun.json); the widget's Kotlin copy
 * (SunTimes.kt) is tested against the same file.
 */
import type { Locale } from "./format";

// format.ts's numeral, repeated so that this file imports nothing: the web
// loads it on its own, only when a reader picks a city (.arch/0026).
const numeral = (n: number, lang: Locale) => (lang === "en" ? String(n) : String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]));

export interface City {
  id: string;
  ne: string;
  en: string;
  lat: number;
  lon: number;
}

/**
 * The cities a reader can pick, west to east within each province's main
 * towns. Coordinates are GeoNames' (the kundali's district headquarters, and
 * Butwal, Dharan, Pokhara and Bharatpur as their own towns).
 */
export const CITIES: City[] = [
  { id: "ktm", ne: "काठमाडौं", en: "Kathmandu", lat: 27.7017, lon: 85.3206 },
  { id: "pkr", ne: "पोखरा", en: "Pokhara", lat: 28.2096, lon: 83.9856 },
  { id: "brt", ne: "विराटनगर", en: "Biratnagar", lat: 26.4525, lon: 87.2718 },
  { id: "drn", ne: "धरान", en: "Dharan", lat: 26.8125, lon: 87.2836 },
  { id: "ilm", ne: "इलाम", en: "Ilam", lat: 26.9094, lon: 87.9282 },
  { id: "jnk", ne: "जनकपुर", en: "Janakpur", lat: 26.7288, lon: 85.9263 },
  { id: "brg", ne: "वीरगन्ज", en: "Birgunj", lat: 27.0104, lon: 84.8774 },
  { id: "htd", ne: "हेटौंडा", en: "Hetauda", lat: 27.4284, lon: 85.0322 },
  { id: "bhp", ne: "भरतपुर", en: "Bharatpur", lat: 27.6833, lon: 84.4333 },
  { id: "gor", ne: "गोरखा", en: "Gorkha", lat: 28.0, lon: 84.6333 },
  { id: "btw", ne: "बुटवल", en: "Butwal", lat: 27.7006, lon: 83.4483 },
  { id: "tsn", ne: "तानसेन", en: "Tansen", lat: 27.8673, lon: 83.5467 },
  { id: "ghr", ne: "घोराही", en: "Ghorahi", lat: 28.0333, lon: 82.4833 },
  { id: "npj", ne: "नेपालगन्ज", en: "Nepalgunj", lat: 28.05, lon: 81.6167 },
  { id: "srk", ne: "वीरेन्द्रनगर", en: "Birendranagar", lat: 28.6019, lon: 81.6339 },
  { id: "jml", ne: "जुम्ला", en: "Jumla", lat: 29.2747, lon: 82.1838 },
  { id: "dhn", ne: "धनगढी", en: "Dhangadhi", lat: 28.6852, lon: 80.6216 },
  { id: "mnr", ne: "महेन्द्रनगर", en: "Mahendranagar", lat: 28.9632, lon: 80.1789 },
];

export const DEFAULT_CITY = "ktm";

export const cityById = (id: string | null | undefined): City => CITIES.find((c) => c.id === id) ?? CITIES[0];

const RAD = Math.PI / 180;
const NEPAL_MINUTES = 345;

/** The Sun's declination (radians) and the equation of time (minutes) at a UTC instant (ms). */
function sunAt(utc: number): { decl: number; eqTime: number } {
  const date = new Date(utc);
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const leap = new Date(Date.UTC(date.getUTCFullYear(), 1, 29)).getUTCDate() === 29;
  const g = ((2 * Math.PI) / (leap ? 366 : 365)) * ((utc - yearStart) / 86_400_000 - 0.5);
  const eqTime =
    229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  return { decl, eqTime };
}

/** One event's minutes after UTC midnight, worked out twice so the Sun is taken at the event's own time. */
function event(dayUTC: number, lat: number, lon: number, rising: boolean): number | null {
  let minutes = rising ? 360 - 4 * lon : 1080 - 4 * lon;
  for (let pass = 0; pass < 2; pass++) {
    const { decl, eqTime } = sunAt(dayUTC + minutes * 60_000);
    const cosH = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
    if (cosH < -1 || cosH > 1) return null;
    const h = Math.acos(cosH) / RAD;
    minutes = 720 - 4 * (lon + (rising ? h : -h)) - eqTime;
  }
  return minutes;
}

export interface SunTimes {
  /** Minutes after Nepal midnight, rounded; null where the Sun does not rise or set. */
  rise: number | null;
  set: number | null;
}

/** Sunrise and sunset on a Nepal day (`YYYY-MM-DD`) at a place, in Nepal time. */
export function sunTimes(adDay: string, lat: number, lon: number): SunTimes {
  // The Nepal day starts 5:45 before UTC's, so its events fall on the same UTC date.
  const dayUTC = Date.parse(`${adDay}T00:00:00Z`);
  const local = (m: number | null) => (m === null ? null : Math.round(m + NEPAL_MINUTES));
  return { rise: local(event(dayUTC, lat, lon, true)), set: local(event(dayUTC, lat, lon, false)) };
}

/** "6:57" in a 12-hour clock, with "AM"/"PM" in English; Nepali puts बिहान or बेलुका before it. */
export function formatClock(minutes: number, lang: Locale): string {
  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const time = `${numeral(h12, lang)}:${numeral(m, lang).padStart(2, lang === "en" ? "0" : "०")}`;
  if (lang === "en") return `${time} ${h24 < 12 ? "AM" : "PM"}`;
  return `${h24 < 12 ? "बिहान" : "बेलुका"} ${time}`;
}

/** The hero's line: "Sunrise 6:57 AM, sunset 5:12 PM" or "सूर्योदय बिहान ६:५७, सूर्यास्त बेलुका ५:१२". */
export function sunLine(times: SunTimes, lang: Locale): string {
  const en = lang === "en";
  const part = (label: string, m: number | null) => `${label} ${m === null ? "–" : formatClock(m, lang)}`;
  return `${part(en ? "Sunrise" : "सूर्योदय", times.rise)}, ${part(en ? "sunset" : "सूर्यास्त", times.set)}`;
}
