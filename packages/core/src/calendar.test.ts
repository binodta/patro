import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  daysBetween,
  eventFor,
  monthInfo,
  nepalDay,
  nextNepalMidnight,
  todayBS,
  toAD,
  toBS,
  type EventsFile,
  type RangeFile,
} from "./calendar";

// The tests read the committed data/ directly: they check this code against
// what the Go engine wrote, not against fixtures invented here.
const DATA = path.join(__dirname, "../../../../data");
const read = <T>(file: string): T => JSON.parse(readFileSync(path.join(DATA, file), "utf8")) as T;

const range = read<RangeFile>("range.json");
const golden = read<Record<string, [number, number, number]>>("golden/days.json");
const events2083 = read<EventsFile>("events/2083.json");

test("toBS and toAD agree with the engine on every day in the range", () => {
  let n = 0;
  for (const [ad, [year, month, day]] of Object.entries(golden)) {
    assert.deepEqual(toBS(range, ad), { year, month, day }, `toBS(${ad})`);
    assert.equal(toAD(range, { year, month, day }), ad, `toAD(${year}-${month}-${day})`);
    n++;
  }
  assert.ok(n > 99 * 365, `only ${n} golden days`);
});

test("a day outside the range is refused, not approximated", () => {
  assert.equal(toBS(range, "1935-04-12"), null); // the day before the epoch
  const lastMonth = range.years[String(range.last_year)][11];
  const pastEnd = new Date(Date.parse(`${lastMonth.start_ad}T00:00:00Z`) + lastMonth.days * 86_400_000)
    .toISOString()
    .slice(0, 10);
  assert.equal(toBS(range, pastEnd), null);
  assert.equal(toBS(range, "not a date"), null);
  assert.equal(toAD(range, { year: 2091, month: 1, day: 1 }), null);
  assert.equal(toAD(range, { year: 2083, month: 9, day: 31 }), null); // Poush 2083 has 30 days
  assert.equal(toAD(range, { year: 2083, month: 13, day: 1 }), null);
});

test("today is the Nepal day: 18:15 UTC is midnight in Kathmandu", () => {
  assert.equal(nepalDay(new Date("2026-12-22T18:14:59Z")), "2026-12-22");
  assert.equal(nepalDay(new Date("2026-12-22T18:15:00Z")), "2026-12-23");
  assert.deepEqual(todayBS(range, new Date("2026-12-22T10:00:00Z")), { year: 2083, month: 9, day: 7 });
  assert.deepEqual(todayBS(range, new Date("2026-12-22T19:00:00Z")), { year: 2083, month: 9, day: 8 });
});

test("monthInfo lays out a month and labels provisional years", () => {
  assert.deepEqual(monthInfo(range, 2083, 9), {
    year: 2083,
    month: 9,
    days: 30,
    startAD: "2026-12-16",
    firstWeekday: 3, // Wednesday
    provisional: false,
    nameNe: "पुष",
    nameEn: "Poush",
  });
  assert.equal(monthInfo(range, 2085, 1)?.provisional, true);
  assert.equal(monthInfo(range, 2091, 1), null);
});

test("eventFor passes the source's text through and is empty when there is none", () => {
  assert.equal(eventFor(events2083, { year: 2083, month: 9, day: 7 }).tithi, "त्रयोदशी");
  assert.deepEqual(eventFor(events2083, { year: 2084, month: 9, day: 7 }), {}); // wrong year
  assert.deepEqual(eventFor(undefined, { year: 2085, month: 1, day: 1 }), {}); // no data
});

test("daysBetween counts calendar days", () => {
  assert.equal(daysBetween("2026-12-22", "2027-04-14"), 113);
  assert.equal(daysBetween("2027-04-14", "2026-12-22"), -113);
});

test("the next Nepal midnight is 18:15 UTC", () => {
  assert.equal(new Date(nextNepalMidnight(Date.parse("2026-12-22T10:00:00Z"))).toISOString(), "2026-12-22T18:15:00.000Z");
  // At 18:15 exactly it is already the new day, so the next one is tomorrow's.
  assert.equal(new Date(nextNepalMidnight(Date.parse("2026-12-22T18:15:00Z"))).toISOString(), "2026-12-23T18:15:00.000Z");
  assert.equal(nepalDay(nextNepalMidnight(Date.parse("2026-12-22T18:14:59Z"))), "2026-12-23");
});
