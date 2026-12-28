// Writes fixtures/sun.json: sunrise and sunset, in minutes after Nepal
// midnight, for three far-apart cities over 2026-2028, from astronomy-engine's
// full ephemeris (the kundali's library). sun.ts's short formula, and the
// widget's copy of it, are tested against these (.arch/0026). Run it from the
// repo root after npm ci:
//   node packages/core/scripts/sun-golden.mjs
import { writeFileSync } from "node:fs";
import { Body, Observer, SearchRiseSet } from "astronomy-engine";

const cities = { ktm: [27.7017, 85.3206], brt: [26.4525, 87.2718], dhn: [28.6852, 80.6216] };
const NEPAL = 345 * 60_000;
const out = { note: "minutes after Nepal midnight (UTC+05:45), from astronomy-engine 2.1.19", days: {} };
for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2028, 11, 31); t += 3 * 86_400_000) {
  const day = new Date(t).toISOString().slice(0, 10);
  const start = new Date(t - NEPAL); // Nepal midnight
  out.days[day] = {};
  for (const [id, [lat, lon]] of Object.entries(cities)) {
    const o = new Observer(lat, lon, 0);
    const minutes = (dir) => Math.round((SearchRiseSet(Body.Sun, o, dir, start, 1).date.getTime() - start.getTime()) / 60_000);
    out.days[day][id] = [minutes(+1), minutes(-1)];
  }
}
writeFileSync(new URL("../fixtures/sun.json", import.meta.url), JSON.stringify(out) + "\n");
console.log(Object.keys(out.days).length, "days");
