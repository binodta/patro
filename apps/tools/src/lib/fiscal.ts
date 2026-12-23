/**
 * Nepal's fiscal year starts on Shrawan 1, and new tax rates with it. The day
 * comes from the generated calendar data, like every date on the site.
 */
import type { RangeFile } from "@patro/core";

/** The AD day the next fiscal year starts: "2083/84" ends as BS 2084 reaches Shrawan. */
export function nextFiscalYear(fiscalYear: string, range: RangeFile): string {
  const shrawan = range.years[String(Number(fiscalYear.slice(0, 4)) + 1)]?.[3];
  if (!/^\d{4}\/\d\d$/.test(fiscalYear) || !shrawan) throw new Error(`not a fiscal year: ${fiscalYear}`);
  return shrawan.start_ad;
}
