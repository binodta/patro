import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { eventFor, isRedDay, monthInfo, redWeekdays, type EventsFile, type RangeFile } from "./calendar";
import { holidayNote, nepalSambatLine, tibetanLine, tibetanNames } from "./strings";

const events = JSON.parse(
  readFileSync(path.join(__dirname, "../../../../data/events/2083.json"), "utf8"),
) as EventsFile;

test("the Tibetan date of a day, in both languages", () => {
  // 2083-09-11 is 2026-12-26: day 18 of month 11 of the Fire Horse year 2153.
  const day = eventFor(events, { year: 2083, month: 9, day: 11 });
  assert.equal(tibetanLine(day, "en"), "Tibetan (Phugpa) 2153: month 11, day 18");
  assert.equal(tibetanLine(day, "ne"), "तिब्बती (फुग्पा) २१५३: ११ महिना १८ गते");
  assert.equal(tibetanLine(day, "en", true), "Tibetan 2153: month 11, day 18");
  assert.equal(tibetanNames(day, events, "en"), "Fire Horse ♂ year · Earth Tiger ♂ month");
  assert.equal(tibetanNames(day, events, "ne"), "आगो घोडा ♂ वर्ष · माटो बाघ ♂ महिना");
});

test("a leap month is said so", () => {
  // Nepal's Gyalpo Lhosar 2027 is the first day of the Phugpa leap month 2.
  const day = eventFor(events, { year: 2083, month: 11, day: 25 });
  assert.equal(tibetanLine(day, "en"), "Tibetan (Phugpa) 2154: leap month 2, day 1");
  assert.equal(tibetanNames(day, events, "en"), "Fire Sheep ♀ year · Iron Snake ♀ month");
});

test("a day without data says nothing", () => {
  assert.equal(tibetanLine({}, "en"), "");
  assert.equal(tibetanNames({}, undefined, "en"), "");
});

test("a Sunday off is red and says why, a Sunday before it is not", () => {
  const sunday = eventFor(events, { year: 2083, month: 9, day: 12 });
  assert.equal(isRedDay(sunday, 0), true);
  assert.equal(holidayNote(sunday, 0, events, "en"), "Government offices and schools closed");
  assert.equal(isRedDay({}, 0), false);
});

test("the Nepal Sambat date of a day, in both languages", () => {
  const at = (month: number, day: number) => eventFor(events, { year: 2083, month, day });
  assert.equal(nepalSambatLine(at(9, 11), "ne"), "ने.सं. ११४७ थिंलागा तृतीया");
  assert.equal(nepalSambatLine(at(9, 11), "en"), "Nepal Sambat 1147 Thinla Ga Tritiya");
  assert.equal(nepalSambatLine(at(7, 24), "ne"), "ने.सं. ११४७ कछलाथ्व पारु"); // Mha Puja
  assert.equal(nepalSambatLine(at(7, 23), "ne"), "ने.सं. ११४६ कौलागा आमाइ");
  assert.equal(nepalSambatLine(at(2, 5), "ne"), "ने.सं. ११४६ अनलाथ्व तृतीया"); // the leap month
  assert.equal(nepalSambatLine(at(2, 17), "ne"), "ने.सं. ११४६ अनलाथ्व पुन्हि");
  assert.equal(nepalSambatLine({}, "en"), "");
});

test("the Sunday column is red where all its Sundays are off", () => {
  const range = JSON.parse(readFileSync(path.join(__dirname, "../../../../data/range.json"), "utf8")) as RangeFile;
  const at = (year: number, month: number) =>
    JSON.parse(readFileSync(path.join(__dirname, `../../../../data/events/${year}.json`), "utf8")) as EventsFile;
  // Poush 2083: every Sunday off. Chaitra 2082: off only from the 23rd.
  assert.deepEqual(redWeekdays(monthInfo(range, 2083, 9)!, at(2083, 9)), [true, false, false, false, false, false, true]);
  assert.deepEqual(redWeekdays(monthInfo(range, 2082, 12)!, at(2082, 12)), [false, false, false, false, false, false, true]);
  assert.deepEqual(redWeekdays(monthInfo(range, 2083, 9)!, undefined), [false, false, false, false, false, false, true]);
});
