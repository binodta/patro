import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { bsSpan, nextBirthday } from "./age";
import type { RangeFile } from "./calendar";

const range = JSON.parse(
  readFileSync(path.join(__dirname, "../../../../data/range.json"), "utf8"),
) as RangeFile;

test("an age counts whole BS years, months and days", () => {
  assert.deepEqual(bsSpan(range, { year: 2050, month: 1, day: 1 }, { year: 2083, month: 9, day: 7 }), {
    years: 33,
    months: 8,
    days: 6,
    totalDays: 12306,
  });
  assert.deepEqual(bsSpan(range, { year: 2083, month: 9, day: 7 }, { year: 2083, month: 9, day: 7 }), {
    years: 0,
    months: 0,
    days: 0,
    totalDays: 0,
  });
});

test("days borrow the length of the month before", () => {
  // Baishakh 31 to Asar 5, 2083: one month to Jestha 31, then 5 days (Jestha has 31).
  assert.deepEqual(bsSpan(range, { year: 2083, month: 1, day: 31 }, { year: 2083, month: 3, day: 5 }), {
    years: 0,
    months: 1,
    days: 5,
    totalDays: 36,
  });
  // Across a new year: Chaitra 20, 2082 to Baishakh 3, 2083.
  const span = bsSpan(range, { year: 2082, month: 12, day: 20 }, { year: 2083, month: 1, day: 3 });
  assert.equal(span?.years, 0);
  assert.equal(span?.months, 0);
  assert.equal(span?.days, span?.totalDays);
});

test("a span that runs backwards or leaves the range is refused", () => {
  assert.equal(bsSpan(range, { year: 2083, month: 9, day: 8 }, { year: 2083, month: 9, day: 7 }), null);
  assert.equal(bsSpan(range, { year: 1900, month: 1, day: 1 }, { year: 2083, month: 9, day: 7 }), null);
});

test("the next birthday is this year's, or next year's once it has passed", () => {
  const today = { year: 2083, month: 9, day: 7 };
  assert.deepEqual(nextBirthday(range, { year: 2050, month: 9, day: 7 }, today), { bs: today, days: 0 });
  assert.deepEqual(nextBirthday(range, { year: 2050, month: 9, day: 8 }, today), {
    bs: { year: 2083, month: 9, day: 8 },
    days: 1,
  });
  assert.deepEqual(nextBirthday(range, { year: 2050, month: 9, day: 6 }, today)?.bs, { year: 2084, month: 9, day: 6 });
});
