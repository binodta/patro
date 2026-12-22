// Copies the generated data the browser needs into public/, so it is served
// beside the pages: range.json and events for the today-correction script and
// the app's data updates (with manifest.json, .arch/0004), and the ICS feeds
// for calendar subscriptions. data/ stays the one source; these
// copies are gitignored build output.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const data = fileURLToPath(new URL("../../../data/", import.meta.url));
const pub = fileURLToPath(new URL("../public/", import.meta.url));

rmSync(`${pub}data`, { recursive: true, force: true });
mkdirSync(`${pub}data`, { recursive: true });
cpSync(`${data}range.json`, `${pub}data/range.json`);
cpSync(`${data}events`, `${pub}data/events`, { recursive: true });
cpSync(`${data}manifest.json`, `${pub}data/manifest.json`);
cpSync(`${data}ics/holidays.ics`, `${pub}holidays.ics`);
cpSync(`${data}ics/festivals.ics`, `${pub}festivals.ics`);
