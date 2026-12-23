/**
 * A kundali from positions in the sky: signs, houses, nakshatra, navamsa and
 * the Vimshottari dasha, where the methods disagree, and what a few minutes
 * would change (.arch/0011). It reports positions and dates, no predictions.
 */
import { instantOf } from "./clock.ts";
import { ayanamsa, lagna, modernMoon, modernSun, planet, PLANETS, rahu, sunriseAfter, type Planet } from "./sky.ts";
import { suryaMoon, suryaSun, turn } from "./surya.ts";

export type Graha = "sun" | "moon" | Planet | "rahu" | "ketu";
export const GRAHAS: Graha[] = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];

const NAKSHATRA = 360 / 27;
const DAY = 86_400_000;
/** The sidereal year (.arch/0011, D5). */
const YEAR = 365.25636 * DAY;
/** The dasha lords in order, from Ashwini's, and their years: 120 in all. */
export const LORDS: [Graha, number][] = [
  ["ketu", 7], ["venus", 20], ["sun", 6], ["moon", 10], ["mars", 7], ["rahu", 18], ["jupiter", 16], ["saturn", 19], ["mercury", 17],
];

/** 0 = Mesh to 11 = Meen. */
export const signOf = (lon: number) => Math.floor(turn(lon) / 30);
/** The sign of the ninth of a sign a longitude is in, counted on from Mesh. */
export const navamsaOf = (lon: number) => Math.floor((turn(lon) * 9) / 30) % 12;
/** 0 = Ashwini to 26 = Revati. */
export const nakshatraOf = (lon: number) => Math.floor(turn(lon) / NAKSHATRA);
/** 1 to 4. */
export const padaOf = (lon: number) => (Math.floor((turn(lon) * 4) / NAKSHATRA) % 4) + 1;

export interface Period {
  lord: Graha;
  /** UTC ms. The first period began before the birth; this is the birth. */
  from: number;
  to: number;
}

/** The nine dashas from a birth: the first is what the Moon has left of its nakshatra. */
export function dashas(moon: number, birth: number): Period[] {
  const at = turn(moon) / NAKSHATRA;
  const first = Math.floor(at);
  let from = birth;
  return LORDS.map((_, i) => {
    const [lord, years] = LORDS[(first + i) % 9];
    const to = from + years * YEAR * (i ? 1 : 1 - (at - first));
    const period = { lord, from, to };
    from = to;
    return period;
  });
}

export interface Birth {
  /** The AD day in Nepal. */
  ad: string;
  /** Minutes after midnight, on Nepal's clock of the time. */
  minutes: number;
  lat: number;
  lon: number;
}

export type Fact = "lagna" | "rashi" | "nakshatra" | "pada";
type Facts = Record<Fact, number>;

export interface Change {
  /** Minutes from the given time, before (−) or after. */
  minutes: number;
  fact: Fact;
  value: number;
}

export interface Kundali {
  utc: number;
  ayanamsa: number;
  lagna: number;
  /** Sidereal longitudes, degrees. */
  at: Record<Graha, number>;
  facts: Facts;
  dashas: Period[];
  /** What all-modern astronomy, which many apps use, says of the Moon and Sun. */
  modern: { moon: number; sun: number; dashas: Period[] };
  /** What changes within five minutes of the time given. */
  close: Change[];
  sunrise: number;
  /** Born before that day's sunrise, so a china counts the day before. */
  beforeSunrise: boolean;
}

/** How far each way a birth time is tried. */
const CLOSE_MINUTES = 5;

const factsAt = (lagnaLon: number, moon: number): Facts => ({
  lagna: signOf(lagnaLon),
  rashi: signOf(moon),
  nakshatra: nakshatraOf(moon),
  pada: padaOf(moon),
});

export function kundali(birth: Birth): Kundali {
  const { lat, lon } = birth;
  const utc = instantOf(birth.ad, birth.minutes);
  const moon = suryaMoon(utc);
  const node = rahu(utc);
  const at = { sun: suryaSun(utc), moon, rahu: node, ketu: turn(node + 180) } as Record<Graha, number>;
  for (const p of PLANETS) at[p] = planet(p, utc);
  const rising = lagna(utc, lat, lon);
  const facts = factsAt(rising, moon);

  const close: Change[] = [];
  for (const way of [-1, 1]) {
    const seen = new Set<Fact>();
    for (let m = 1; m <= CLOSE_MINUTES; m++) {
      const t = utc + way * m * 60_000;
      const then = factsAt(lagna(t, lat, lon), suryaMoon(t));
      for (const fact of Object.keys(facts) as Fact[]) {
        if (then[fact] === facts[fact] || seen.has(fact)) continue;
        seen.add(fact);
        close.push({ minutes: way * m, fact, value: then[fact] });
      }
    }
  }

  const modern = modernMoon(utc);
  const sunrise = sunriseAfter(instantOf(birth.ad, 0), lat, lon);
  return {
    utc,
    ayanamsa: ayanamsa(utc),
    lagna: rising,
    at,
    facts,
    dashas: dashas(moon, utc),
    modern: { moon: modern, sun: modernSun(utc), dashas: dashas(modern, utc) },
    close,
    sunrise,
    beforeSunrise: utc < sunrise,
  };
}
