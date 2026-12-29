// Is the next BS year's calendar data in, or late? (.arch/0001, Phase 1b)
//
// The weekly run (.github/workflows/calendar.yml) fails, which GitHub emails
// to the owner, when:
//
// - Sajilo, the open source of the festival seed, has a year this repository
//   has not taken in yet: run build.py for it.
// - the next BS year starts within SEED_DAYS days and its festival seed or
//   saait is still missing. The Panchanga Samiti's approved calendar normally
//   reaches the market around Magh, about 80 days before the year starts.
// - the next year starts within LIST_DAYS days with no official holiday list,
//   or this year has none (festivals/holidays/README.md). The Ministry's list
//   normally comes around Falgun or Chaitra.
//
// It reads only this repository and, for the Sajilo check, GitHub's public API.
// A network failure there is a warning, never a failure, so a blip sends no mail.
//
// Usage: node tools/festivals/check-year.mjs [YYYY-MM-DD to pretend it is]
import { existsSync, readFileSync } from "node:fs";

const SEED_DAYS = 75;
const LIST_DAYS = 30;
// SAJILO_API points the check at another server, for testing it.
const SAJILO = process.env.SAJILO_API ?? "https://api.github.com/repos/adarshaacharya/sajilo/contents/data/calendar-events";

const root = new URL("../../", import.meta.url);
const has = (path) => existsSync(new URL(path, root));
const range = JSON.parse(readFileSync(new URL("data/range.json", root), "utf8"));

// Today in Nepal (+05:45), as every surface counts it.
const now = process.argv[2] ? Date.parse(`${process.argv[2]}T12:00:00Z`) : Date.now();
if (Number.isNaN(now)) throw new Error(`not a date: ${process.argv[2]}`);
const today = new Date(now + 345 * 60_000).toISOString().slice(0, 10);

const startOf = (year) => range.years[String(year)]?.[0]?.start_ad;
let year = range.first_year;
while (startOf(year + 1) && startOf(year + 1) <= today) year++;
const next = year + 1;
const days = startOf(next) ? Math.round((Date.parse(startOf(next)) - Date.parse(today)) / 86_400_000) : Infinity;

let failed = false;
const report = (bad, line) => {
  console.log(`${bad ? "::error::" : ""}${line}`);
  if (bad) failed = true;
};

console.log(`Today is BS ${year} (${today}); BS ${next} starts ${startOf(next) ?? "outside range.json"}, in ${days} days.`);
for (const [what, path] of [
  ["festival seed", `festivals/seed/${next}.json`],
  ["saait", `festivals/saait/${next}.json`],
]) {
  const ok = has(path);
  report(!ok && days <= SEED_DAYS, `BS ${next} ${what}: ${ok ? "in" : `missing (${path})`}`);
}
for (const y of [year, next]) {
  const ok = has(`festivals/holidays/${y}.json`);
  report(!ok && (y === year || days <= LIST_DAYS), `BS ${y} public holiday list: ${ok ? "in" : "missing"}`);
}

// Has Sajilo published the next year? Its folder appears when it has.
try {
  const headers = { accept: "application/vnd.github+json", "user-agent": "patro-check-year" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`${SAJILO}/${next}`, { headers, signal: AbortSignal.timeout(15_000) });
  if (res.status === 404) console.log(`Sajilo has no BS ${next} yet.`);
  else if (!res.ok) console.log(`::warning::Sajilo check: HTTP ${res.status}`);
  else report(!has(`festivals/seed/${next}.json`), `Sajilo now has BS ${next}: python3 tools/festivals/build.py <sajilo> ${next}`);
} catch (err) {
  console.log(`::warning::Sajilo check failed: ${err.message}`);
}

if (failed) process.exitCode = 1;
