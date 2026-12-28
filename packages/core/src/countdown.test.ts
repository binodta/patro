import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import path from "node:path";
import type { RangeFile } from "./calendar";
import { festivalDays, nextFestivalDays, type MajorFestival } from "./countdown";

const data = path.join(__dirname, "../../../../data");
const range = JSON.parse(readFileSync(path.join(data, "range.json"), "utf8")) as RangeFile;
const festivals = (JSON.parse(readFileSync(path.join(data, "festivals.json"), "utf8")) as { festivals: MajorFestival[] }).festivals;
const dashain = festivals.find((f) => f.slug === "dashain")!;

test("a festival's coming main days: the tika, from the day on", () => {
  const days = festivalDays(range, dashain, "2025-01-01", "ne");
  assert.ok(days.length >= 2);
  assert.equal(days[0].name, "दशैं २०८२");
  assert.ok(days[0].part.length > 0, "the tika is named");
  assert.equal(days[0].slug, "dashain");
  for (let i = 1; i < days.length; i++) assert.ok(days[i].ad > days[i - 1].ad);
  // A day that has gone is left out; the day itself is kept.
  assert.deepEqual(festivalDays(range, dashain, days[0].ad, "en")[0].ad, days[0].ad);
  assert.equal(festivalDays(range, dashain, days[0].ad, "en")[0].name, "Dashain 2082");
  assert.equal(festivalDays(range, dashain, "2099-01-01", "ne").length, 0);
});

test("the next festival: every festival's coming day, in date order", () => {
  const days = nextFestivalDays(range, festivals, "2026-12-28", "en");
  assert.ok(days.length > 3);
  assert.ok(days.every((d) => d.ad >= "2026-12-28"));
  for (let i = 1; i < days.length; i++) assert.ok(days[i].ad >= days[i - 1].ad);
  assert.ok(nextFestivalDays(range, festivals, "2020-01-01", "en", 5).length === 5);
});
