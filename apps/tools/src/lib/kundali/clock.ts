/**
 * Nepal's clock at a birth: +05:30 until the end of 1985 and +05:45 since
 * (the tz database's Asia/Kathmandu; the calendar starts in 1935, after the
 * change of 1920). The clocks went from 00:00 to 00:15 on 1 January 1986.
 */
const MINUTE = 60_000;
const CHANGED = "1986-01-01";

export const offsetOn = (ad: string) => (ad < CHANGED ? 330 : 345);

/** The UTC instant (ms) of a wall time in Nepal: an AD day and minutes after midnight. */
export const instantOf = (ad: string, minutes: number) => Date.parse(`${ad}T00:00:00Z`) + (minutes - offsetOn(ad)) * MINUTE;

/** The AD day in Nepal at a UTC instant (ms). */
export function dayAt(utc: number): string {
  const day = (offset: number) => new Date(utc + offset * MINUTE).toISOString().slice(0, 10);
  return utc < instantOf(CHANGED, 15) ? day(330) : day(345);
}
