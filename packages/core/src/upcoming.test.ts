import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { EventsFile, RangeFile } from "./calendar";
import { holidayNote } from "./strings";
import { monthFestivals, nextHoliday, upcomingFestivals } from "./upcoming";
import { weekdayOf } from "./format";
import { publicHolidays } from "./holidays";

const data = path.join(__dirname, "../../../../data");
const range = JSON.parse(readFileSync(path.join(data, "range.json"), "utf8")) as RangeFile;
const eventsFor = (year: number): EventsFile | undefined => {
  try {
    return JSON.parse(readFileSync(path.join(data, `events/${year}.json`), "utf8")) as EventsFile;
  } catch {
    return undefined;
  }
};

test("the next festivals from a day, in order, counted in days", () => {
  const list = upcomingFestivals(range, eventsFor, "2026-12-22", 3);
  assert.equal(list.length, 3);
  assert.deepEqual(list[0].bs, { year: 2083, month: 9, day: 8 }); // tomorrow
  assert.equal(list[0].inDays, 1);
  assert.ok(list[1].inDays >= list[0].inDays && list[2].inDays >= list[1].inDays);
});

test("a festival on the day itself counts as zero days", () => {
  const [first] = upcomingFestivals(range, eventsFor, "2026-12-25", 1); // Christmas, BS 2083-09-10
  assert.equal(first.inDays, 0);
  assert.equal(first.event.holiday, true);
});

test("the list stops where the festival data ends", () => {
  const all = upcomingFestivals(range, eventsFor, "2027-04-01", 1000);
  assert.ok(all.every((f) => f.bs.year === 2083));
});

test("the next public holiday is a full one, after today", () => {
  // From Christmas Day itself: not Christmas again.
  const next = nextHoliday(range, eventsFor, "2026-12-25");
  assert.ok(next && next.inDays > 0);
  assert.equal(next.event.holiday, true);
  assert.equal(next.event.holiday_scope, undefined);
  assert.equal(nextHoliday(range, eventsFor, "2026-12-24")?.ad, "2026-12-25");
});

test("a year with no official list does not count its Saturdays", () => {
  // The same year, its list's mark taken off: every Saturday is red then.
  const unofficial = (year: number) => {
    const file = eventsFor(year);
    return file && { ...file, official_holidays: undefined };
  };
  for (let day = "2026-12-22"; ; ) {
    const next = nextHoliday(range, unofficial, day);
    if (!next) break;
    assert.notEqual(new Date(next.ad).getUTCDay(), 6, next.ad);
    day = next.ad;
  }
});

test("no next holiday past the last year with data", () => {
  assert.equal(nextHoliday(range, eventsFor, "2030-01-01"), null);
});

test("a month's festivals: every festival day of the month, in order, with its weekday", () => {
  const list = monthFestivals(range, eventsFor, 2083, 11); // Falgun 2083
  const events = eventsFor(2083)!;
  const expected = Object.keys(events.days)
    .filter((k) => k.startsWith("11-") && events.days[k].festival)
    .map((k) => Number(k.slice(3)))
    .sort((a, b) => a - b);
  assert.deepEqual(list.map((f) => f.bs.day), expected);
  for (const f of list) assert.equal(f.weekday, weekdayOf(f.ad));
  // Maha Shivaratri, Falgun 22 = Saturday 2027-03-06, a public holiday.
  const shivaratri = list.find((f) => f.bs.day === 22)!;
  assert.equal(shivaratri.ad, "2027-03-06");
  assert.equal(shivaratri.weekday, 6);
  assert.equal(holidayNote(shivaratri.event, shivaratri.weekday, events, "en"), "Public holiday");
});

test("a month with no festival data lists nothing", () => {
  assert.deepEqual(monthFestivals(range, eventsFor, 2090, 1), []);
  assert.deepEqual(monthFestivals(range, eventsFor, 2083, 13), []);
});

test("a year's public holidays: the official list, in date order", () => {
  const list = publicHolidays(range, eventsFor(2083), 2083, "en");
  assert.ok(list.length > 20);
  assert.deepEqual(list[0].bs, { year: 2083, month: 1, day: 1 });
  assert.equal(list[0].who, "Everyone");
  for (let i = 1; i < list.length; i++) assert.ok(list[i].ad > list[i - 1].ad);
  // A weekly Sunday off is not a public holiday.
  assert.ok(list.every((h) => h.weekday !== 0 || h.name !== "" || h.everyone));
  assert.equal(publicHolidays(range, eventsFor(2083), 2083, "ne").length, list.length);
});
