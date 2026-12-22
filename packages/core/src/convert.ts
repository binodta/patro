/**
 * The converter's input handling: what a reader typed, checked and converted.
 * It is pure so the rules are tested here rather than only in a browser.
 */
import { monthInfo, toAD, toBS, type BSDate, type RangeFile } from "./calendar";
import { toASCIIDigits } from "./format";

export type BSInputResult =
  | { ok: true; bs: BSDate; ad: string }
  | { ok: false; error: "not-a-number" }
  | { ok: false; error: "out-of-range" }
  | { ok: false; error: "day-too-large"; days: number };

/**
 * Converts a typed BS date. The year and day may be written in ASCII or
 * Devanagari digits; the month is the select's value, 1-12.
 */
export function convertBSInput(range: RangeFile, yearText: string, month: number, dayText: string): BSInputResult {
  const yearDigits = toASCIIDigits(yearText.trim());
  const dayDigits = toASCIIDigits(dayText.trim());
  if (!/^\d+$/.test(yearDigits) || !/^\d+$/.test(dayDigits)) return { ok: false, error: "not-a-number" };
  const year = Number(yearDigits);
  const day = Number(dayDigits);
  const info = monthInfo(range, year, month);
  if (!info) return { ok: false, error: "out-of-range" };
  if (day < 1 || day > info.days) return { ok: false, error: "day-too-large", days: info.days };
  const bs = { year, month, day };
  return { ok: true, bs, ad: toAD(range, bs) as string };
}

export type ADInputResult = { ok: true; bs: BSDate; ad: string } | { ok: false; error: "out-of-range" };

/** Converts an AD day from a date input (`YYYY-MM-DD`). */
export function convertADInput(range: RangeFile, ad: string): ADInputResult {
  const bs = toBS(range, ad);
  return bs ? { ok: true, bs, ad } : { ok: false, error: "out-of-range" };
}
