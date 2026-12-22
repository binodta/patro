import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { RangeFile } from "./calendar";
import {
  adMonthName,
  bsPath,
  formatADDate,
  formatBSDate,
  numeral,
  toASCIIDigits,
  toDevanagariDigits,
  weekdayName,
  weekdayOf,
} from "./format";

const range = JSON.parse(
  readFileSync(path.join(__dirname, "../../../../data/range.json"), "utf8"),
) as RangeFile;

test("digits convert both ways", () => {
  assert.equal(toDevanagariDigits("2083/09/07"), "२०८३/०९/०७");
  assert.equal(toASCIIDigits("२०८३/०९/०७"), "2083/09/07");
  assert.equal(numeral(2083, "ne"), "२०८३");
  assert.equal(numeral(2083, "en"), "2083");
});

test("a BS date reads in either language", () => {
  const d = { year: 2083, month: 9, day: 7 };
  assert.equal(formatBSDate(range, d, "ne"), "पुष ७, २०८३");
  assert.equal(formatBSDate(range, d, "en"), "Poush 7, 2083");
});

test("the share path is zero-padded", () => {
  assert.equal(bsPath({ year: 2083, month: 9, day: 7 }), "/2083/09/07");
});

test("weekdays and AD dates read in either language", () => {
  assert.equal(weekdayOf("2026-12-22"), 2);
  assert.equal(weekdayName(2, "ne"), "मङ्गलबार");
  assert.equal(weekdayName(2, "en"), "Tuesday");
  assert.equal(formatADDate("2026-12-22", "en"), "22 December 2026");
  assert.equal(formatADDate("2026-12-22", "ne"), "२२ डिसेम्बर २०२६");
  assert.equal(formatADDate("2027-04-04", "en"), "4 April 2027");
  assert.equal(adMonthName(12, "en", true), "Dec");
  assert.equal(adMonthName(12, "ne", true), "डिसेम्बर");
});
