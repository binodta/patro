import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { monthsWithout, nextDay, saaitMonths, saaitYears, shownYears, type SaaitFile } from "./saait.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(`../../../../../data/${p}`, import.meta.url), "utf8"));
const range = read("range.json");
const file = read("saait.json");
// range.json's lookup, as @patro/core's toAD does it: the month's start plus the day.
const toAD = ({ year, month, day }: { year: number; month: number; day: number }) => {
  const m = range.years[String(year)]?.find((x: { m: number }) => x.m === month);
  if (!m || day < 1 || day > m.days) return null;
  return new Date(Date.parse(`${m.start_ad}T00:00:00Z`) + (day - 1) * 86_400_000).toISOString().slice(0, 10);
};

test("2083 is the newest year with saait", () => {
  assert.equal(saaitYears(file)[0], 2083);
});

test("2083's wedding days, as its calendar prints them, with their AD dates", () => {
  const months = saaitMonths(file, toAD, 2083, "marriage");
  assert.deepEqual(
    months.map((m) => [m.month, m.days.map((d) => d.bs.day)]),
    [
      [1, [7, 8, 22, 23, 24, 25, 30, 31]],
      [3, [9, 13, 14, 15, 17, 18, 23]],
      [8, [9, 10, 16, 17, 19, 24, 25, 26]],
      [10, [4, 12, 15, 19, 20, 27]],
      [11, [3, 4, 11, 12, 15, 16, 17, 18, 20, 25, 26, 30]],
    ],
  );
  const magh4 = months[3].days[0];
  // Magh 2083 starts on 2027-01-15, so Magh 4 is a Monday, 18 January 2027.
  assert.equal(range.years["2083"][9].start_ad, "2027-01-15");
  assert.equal(magh4.ad, "2027-01-18");
  assert.equal(magh4.weekday, 1);
  assert.deepEqual(monthsWithout(months), [2, 4, 5, 6, 7, 9, 12]);
});

test("2083's bratabandha days", () => {
  const months = saaitMonths(file, toAD, 2083, "bratabandha");
  assert.deepEqual(
    months.map((m) => [m.month, m.days.map((d) => d.bs.day)]),
    [
      [1, [20, 21, 23]],
      [3, [10]],
      [10, [25]],
      [11, [10, 13, 26]],
      [12, [3, 4, 10, 25, 28]],
    ],
  );
});

test("the next day is the first on or after today", () => {
  const months = saaitMonths(file, toAD, 2083, "marriage");
  const first = months[3].days[0];
  assert.equal(nextDay(months, first.ad), first);
  assert.equal(nextDay(months, "2099-01-01"), null);
});

test("the page keeps this year's days while any is ahead, and adds next year's once it is out", () => {
  // A stand-in for BS 2084's list, which comes with its calendar.
  const both: SaaitFile = { schema: 1, years: { ...file.years, "2084": { marriage: [[1, 7]], bratabandha: [] } } };
  assert.deepEqual(shownYears(file, toAD, 2083, "2026-12-29"), [2083]);
  assert.deepEqual(shownYears(both, toAD, 2083, "2026-12-29"), [2083, 2084]);
  // Chaitra 28, 2083 (2027-04-11) is its last saait, a bratabandha.
  assert.equal(toAD({ year: 2083, month: 12, day: 28 }), "2027-04-11");
  assert.deepEqual(shownYears(both, toAD, 2083, "2027-04-11"), [2083, 2084]);
  assert.deepEqual(shownYears(both, toAD, 2083, "2027-04-12"), [2084]);
  assert.deepEqual(shownYears(both, toAD, 2084, "2027-04-14"), [2084]);
  // With no list for the year ahead, the newest stays, its days all past.
  assert.deepEqual(shownYears(file, toAD, 2083, "2027-04-12"), [2083]);
  assert.deepEqual(shownYears(file, toAD, 2084, "2027-04-14"), [2083]);
});
