/**
 * The sky by modern astronomy, less the Lahiri (Chitra-paksha) ayanamsa: the
 * planets, the lunar node, the rising point and the sunrise (.arch/0011, D1,
 * D4). The only file that loads Astronomy Engine.
 */
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, Observer, SearchRiseSet, SiderealTime, SunPosition } from "astronomy-engine";
import { turn } from "./surya.ts";

const RAD = Math.PI / 180;
const sin = (deg: number) => Math.sin(deg * RAD);
const cos = (deg: number) => Math.cos(deg * RAD);

export const PLANETS = ["mars", "mercury", "jupiter", "venus", "saturn"] as const;
export type Planet = (typeof PLANETS)[number];
const BODY: Record<Planet, Body> = { mars: Body.Mars, mercury: Body.Mercury, jupiter: Body.Jupiter, venus: Body.Venus, saturn: Body.Saturn };

/** Julian centuries from J2000. */
const centuries = (utc: number) => (utc / 86_400_000 + 2_440_587.5 - 2_451_545) / 36_525;

/** The mean node's longitude of date (Meeus, 47.7). */
const meanNode = (t: number) => turn(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t);

/** Nutation in longitude, degrees: its two largest terms, good to 1″. */
const nutation = (t: number) => (-17.2 * sin(meanNode(t)) - 1.32 * sin(2 * (280.4665 + 36_000.7698 * t))) / 3600;

/** The Lahiri ayanamsa: its value at J2000, moved by the general precession (IAU 2006). */
export function ayanamsa(utc: number): number {
  const t = centuries(utc);
  return 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600;
}

/** A tropical longitude of date as a sidereal one. */
const sidereal = (tropical: number, utc: number) => turn(tropical - nutation(centuries(utc)) - ayanamsa(utc));

export const planetTropical = (planet: Planet, utc: number) => Ecliptic(GeoVector(BODY[planet], new Date(utc), true)).elon;
export const planet = (p: Planet, utc: number) => sidereal(planetTropical(p, utc), utc);
export const modernMoon = (utc: number) => sidereal(EclipticGeoMoon(new Date(utc)).lon, utc);
export const modernSun = (utc: number) => sidereal(SunPosition(new Date(utc)).elon, utc);
/** Rahu, as the mean node. Ketu is opposite. */
export const rahu = (utc: number) => turn(meanNode(centuries(utc)) - ayanamsa(utc));

/** The lagna: the point of the ecliptic rising at a place. */
export function lagna(utc: number, lat: number, lon: number): number {
  const t = centuries(utc);
  const ramc = SiderealTime(new Date(utc)) * 15 + lon;
  // The mean obliquity, and nutation's largest term in it.
  const e = 23.4392911 - 0.0130042 * t + (9.2 / 3600) * cos(meanNode(t));
  const rising = Math.atan2(cos(ramc), -(sin(ramc) * cos(e) + Math.tan(lat * RAD) * sin(e))) / RAD;
  return sidereal(rising, utc);
}

/** The first sunrise at a place after an instant, in UTC ms. */
export function sunriseAfter(utc: number, lat: number, lon: number): number {
  const rise = SearchRiseSet(Body.Sun, new Observer(lat, lon, 0), 1, new Date(utc), 2);
  if (!rise) throw new Error("no sunrise"); // cannot happen in Nepal
  return rise.date.getTime();
}
