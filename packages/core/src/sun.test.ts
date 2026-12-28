import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { CITIES, cityById, formatClock, sunLine, sunTimes } from "./sun";

const golden = JSON.parse(readFileSync(path.join(__dirname, "../../fixtures/sun.json"), "utf8")) as {
  days: Record<string, Record<string, [number, number]>>;
};

test("within two minutes of a full ephemeris, on every golden day", () => {
  let worst = 0;
  for (const [day, cities] of Object.entries(golden.days)) {
    for (const [id, [rise, set]] of Object.entries(cities)) {
      const city = cityById(id);
      assert.equal(city.id, id);
      const got = sunTimes(day, city.lat, city.lon);
      worst = Math.max(worst, Math.abs(got.rise! - rise), Math.abs(got.set! - set));
    }
  }
  assert.ok(worst <= 2, `worst difference ${worst} minutes`);
});

test("every city is in Nepal and named in both languages", () => {
  const ids = new Set(CITIES.map((c) => c.id));
  assert.equal(ids.size, CITIES.length);
  for (const c of CITIES) {
    assert.ok(c.lat > 26.3 && c.lat < 30.5 && c.lon > 80 && c.lon < 88.3, c.en);
    assert.ok(c.ne && c.en);
  }
  assert.equal(cityById("nowhere").id, "ktm");
});

test("the clock is written as patros and phones write it", () => {
  assert.equal(formatClock(417, "en"), "6:57 AM");
  assert.equal(formatClock(1032, "en"), "5:12 PM");
  assert.equal(formatClock(720, "en"), "12:00 PM");
  assert.equal(formatClock(425, "ne"), "बिहान ७:०५");
  assert.equal(formatClock(1032, "ne"), "बेलुका ५:१२");
  assert.equal(sunLine({ rise: 417, set: 1032 }, "en"), "Sunrise 6:57 AM, sunset 5:12 PM");
  assert.equal(sunLine({ rise: 417, set: 1032 }, "ne"), "सूर्योदय बिहान ६:५७, सूर्यास्त बेलुका ५:१२");
});
