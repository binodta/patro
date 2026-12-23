import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dashas, kundali, LORDS, nakshatraOf, navamsaOf, padaOf, signOf } from "./chart.ts";
import { dayAt, instantOf, offsetOn } from "./clock.ts";
import { ayanamsa, lagna, modernMoon, PLANETS, planetTropical, sunriseAfter } from "./sky.ts";
import { equate, meanMoon, meanSun, moonApogee, suryaMoon, suryaSun, turn } from "./surya.ts";

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const data = "../../../../../data/";
const dms = (d: number, m: number, s: number) => d + m / 60 + s / 3600;
const apart = (a: number, b: number) => Math.abs(((((a - b + 540) % 360) + 360) % 360) - 180);
const KATHMANDU = { lat: 27.702, lon: 85.321 };

test("the Surya Siddhanta's worked example: 1,811,981 days after the epoch", () => {
  // Burgess's lunar eclipse of 1860: mean Sun 9s 23° 17′ 1″, Moon 3s 9° 44′ 19″.
  assert.ok(apart(meanSun(1_811_981), dms(293, 17, 1)) < 1 / 3600);
  assert.ok(apart(meanMoon(1_811_981), dms(99, 44, 19)) < 1 / 3600);
  // And the Moon’s apogee, 10s 13° 43′ 1″.
  assert.ok(apart(moonApogee(1_811_981), dms(313, 43, 1)) < 2 / 3600);
});

test("the Surya Siddhanta's true Sun, from its solar eclipse example", () => {
  // Mean 1s 12° 53′ 28″, apogee 2s 17° 17′ 23″: true 1s 14° 7′ 58″, as corrected there.
  // The text's sine table is coarser than Math.sin.
  assert.ok(apart(equate(dms(42, 53, 28), dms(77, 17, 23), 14), dms(44, 7, 58)) < 30 / 3600);
});

test("the tithi at sunrise is the published one on at least 98% of days", () => {
  const NAMES = ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पञ्चमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी"];
  // Spellings the source uses.
  const SAME: Record<string, string> = { "द्दितीया": "द्वितीया", "औशी": "औंसी", "पूर्णिमा": "पुर्णिमा" };
  const range = json(`${data}range.json`);
  let same = 0;
  let days = 0;
  const far: string[] = [];
  for (let year = 2075; year <= 2083; year++) {
    const events = json(`${data}events/${year}.json`).days;
    for (const month of range.years[year]) {
      for (let day = 1; day <= month.days; day++) {
        const published = events[`${month.m}-${day}`]?.tithi;
        if (!published) continue;
        const ad = new Date(Date.parse(`${month.start_ad}T00:00:00Z`) + (day - 1) * 86_400_000).toISOString().slice(0, 10);
        const rise = sunriseAfter(instantOf(ad, 0), KATHMANDU.lat, KATHMANDU.lon);
        const at = turn(suryaMoon(rise) - suryaSun(rise)) / 12;
        const i = Math.floor(at);
        const name = i === 14 ? "पुर्णिमा" : i === 29 ? "औंसी" : NAMES[i % 15];
        days++;
        if ((SAME[published] ?? published) === name) same++;
        // How far sunrise is from a change of tithi, in tithis.
        else far.push(`${Math.min(at - i, 1 - (at - i)).toFixed(3)} ${year}-${month.m}-${day} ${published}/${name}`);
      }
    }
  }
  if (process.env.SHOW) console.log(days, same, far.sort().reverse().join("\n"));
  assert.ok(days > 3200, `${days} days compared`);
  assert.ok(same / days >= 0.98, `${same} of ${days}`);
});

test("the planets are within 1′ of JPL Horizons, 1935 to 2033", () => {
  const jpl = json("./jpl.json") as Record<string, Record<string, number>>;
  assert.ok(Object.keys(jpl).length >= 20);
  for (const [day, at] of Object.entries(jpl))
    for (const p of PLANETS) assert.ok(apart(planetTropical(p, Date.parse(`${day}T00:00:00Z`)), at[p]) < 1 / 60, `${p} ${day}`);
});

test("the lagna, ayanamsa and modern Moon match Swiss Ephemeris for 20 births", () => {
  for (const b of json("./lagna.json")) {
    assert.ok(apart(lagna(b.utc, b.lat, b.lon), b.lagna) < 0.002, `lagna ${b.utc}`);
    assert.ok(apart(ayanamsa(b.utc), b.ayanamsa) < 0.0002, `ayanamsa ${b.utc}`);
    assert.ok(apart(modernMoon(b.utc), b.moon) < 0.005, `Moon ${b.utc}`);
  }
});

test("Nepal's clock changed on 1 January 1986", () => {
  assert.equal(offsetOn("1985-12-31"), 330);
  assert.equal(offsetOn("1986-01-01"), 345);
  // One minute before midnight, then 00:15: a minute apart.
  assert.equal(instantOf("1986-01-01", 15) - instantOf("1985-12-31", 23 * 60 + 59), 60_000);
  assert.equal(dayAt(instantOf("1985-12-31", 23 * 60 + 59)), "1985-12-31");
  assert.equal(dayAt(instantOf("1986-01-01", 15)), "1986-01-01");
  assert.equal(dayAt(instantOf("2026-12-24", 0)), "2026-12-24");
});

test("signs, nakshatras, padas and navamsas", () => {
  assert.deepEqual([0, 29.99, 30, 359.99].map(signOf), [0, 0, 1, 11]);
  assert.deepEqual([0, 13.32, 13.34, 359.99].map(nakshatraOf), [0, 0, 1, 26]);
  assert.deepEqual([0, 3.32, 3.34, 10.01, 13.34].map(padaOf), [1, 1, 2, 4, 1]);
  // Movable signs count from themselves, fixed from the ninth, dual from the fifth.
  for (let sign = 0; sign < 12; sign++) assert.equal(navamsaOf(sign * 30 + 1), (sign + [0, 8, 4][sign % 3]) % 12);
  assert.equal(navamsaOf(29.9), 8);
});

test("the dashas run on from the birth, for what the first has left", () => {
  assert.equal(LORDS.reduce((n, [, years]) => n + years, 0), 120);
  const year = 365.25636 * 86_400_000;
  // Halfway through Rohini: half of the Moon's ten years.
  const d = dashas(3.5 * (360 / 27), 0);
  assert.equal(d.length, 9);
  assert.equal(d[0].lord, "moon");
  assert.ok(Math.abs(d[0].to / year - 5) < 1e-9);
  assert.equal(d[1].lord, "mars");
  assert.ok(Math.abs((d[1].to - d[1].from) / year - 7) < 1e-9);
  assert.equal(d[8].lord, "sun");
});

test("a kundali: BS 2055-05-10, 07:30, Kathmandu", () => {
  const k = kundali({ ad: "1998-08-26", minutes: 450, ...KATHMANDU });
  assert.equal(new Date(k.utc).toISOString(), "1998-08-26T01:45:00.000Z");
  assert.deepEqual(k.facts, { lagna: 5, rashi: 5, nakshatra: 13, pada: 1 });
  assert.equal(k.dashas[0].lord, "mars");
  assert.equal(turn(k.at.ketu - k.at.rahu), 180);
  assert.equal(k.beforeSunrise, false);
  assert.deepEqual(k.close, []);
  assert.equal(kundali({ ad: "1998-08-26", minutes: 120, ...KATHMANDU }).beforeSunrise, true);
});

test("a change within five minutes is named with its minute", () => {
  // Walk the day until the lagna changes, then ask from three minutes before.
  const at = (minutes: number) => kundali({ ad: "1998-08-26", minutes, ...KATHMANDU });
  let m = 450;
  while (at(m).facts.lagna === 5) m++;
  assert.deepEqual(at(m - 3).close.find((c) => c.fact === "lagna"), { minutes: 3, fact: "lagna", value: 6 });
  assert.deepEqual(at(m).close.find((c) => c.fact === "lagna"), { minutes: -1, fact: "lagna", value: 5 });
});

test("the birth places are the 77 districts, inside Nepal", () => {
  const places = json("./places.json") as { en: string; lat: number; lon: number }[];
  assert.equal(new Set(places.map((p) => p.en)).size, 77);
  for (const p of places) assert.ok(p.lat > 26.3 && p.lat < 30.5 && p.lon > 80 && p.lon < 88.3, p.en);
});
