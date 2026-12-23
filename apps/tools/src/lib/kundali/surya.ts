/**
 * The Sun and the Moon by the Surya Siddhanta, the method Nepal's almanac
 * committee sets for the tithi and nakshatra (.arch/0011, D1).
 *
 * The constants are the text's own, from Burgess's translation (1860): the
 * revolutions in a Mahayuga from i.29-33, the days in one from i.37, the
 * epicycles from ii.34 and their shrinking from ii.38. The tests repeat its
 * worked example, and compare the tithi with every day the calendar has.
 */

const RAD = Math.PI / 180;
/** Civil days in a Mahayuga of 4,320,000 years. */
const CIVIL_DAYS = 1_577_917_828;
/** The Kali epoch, midnight at Ujjain, 18 February 3102 BC (Julian), as a Julian day at Ujjain. */
const KALI = 588_465.5;
const UJJAIN_LON = 75.77;
/** The Sun's apogee turns 387 times in a Kalpa, so it stands still here. */
const SUN_APOGEE = 77.29;

export const turn = (deg: number) => ((deg % 360) + 360) % 360;

/** Days since the Kali epoch, in Ujjain's mean time, at a UTC instant (ms). */
export const kaliDays = (utc: number) => utc / 86_400_000 + 2_440_587.5 + UJJAIN_LON / 360 - KALI;

/** A mean longitude: whole turns are dropped first, to keep the digits. */
const mean = (days: number, revolutions: number, atEpoch = 0) => turn((((days * revolutions) / CIVIL_DAYS) % 1) * 360 + atEpoch);

export const meanSun = (days: number) => mean(days, 4_320_000);
export const meanMoon = (days: number) => mean(days, 57_753_336);
/** The Moon's apogee stood a quarter turn on at the epoch (i.57-58). */
export const moonApogee = (days: number) => mean(days, 488_203, 90);

/** Mean to true: an epicycle of `size` degrees that shrinks by a third of a degree at the odd quadrants. */
export function equate(meanLon: number, apogee: number, size: number): number {
  const s = Math.sin((meanLon - apogee) * RAD);
  return turn(meanLon - Math.asin((s * (size - Math.abs(s) / 3)) / 360) / RAD);
}

/** The Sun's sidereal longitude in degrees. */
export function suryaSun(utc: number): number {
  return equate(meanSun(kaliDays(utc)), SUN_APOGEE, 14);
}

/** The Moon's sidereal longitude in degrees. */
export function suryaMoon(utc: number): number {
  const days = kaliDays(utc);
  return equate(meanMoon(days), moonApogee(days), 32);
}
