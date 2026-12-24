import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { details, NO_END, parseAlerts, parseIncidents, sortAlerts, type Alert } from "./alerts.ts";
import { esc, renderAlerts, renderIncidents, when, type Fmt } from "./render.ts";

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url), "utf8"));
// Read from BIPAD at 20:4x on 24 December 2026, Nepal time.
const READ = Date.parse("2026-12-24T20:45:00+05:45");
const ne: Fmt = { lang: "ne", day: (iso) => `[${iso}]` };
const en: Fmt = { lang: "en", day: (iso) => `[${iso}]` };

const alert = (over: Partial<Alert>): Alert => ({ id: 1, kind: "river", title: "Flood warning at A-1, B", titleNe: "", description: "", started: READ - 3_600_000, expires: null, ...over });

test("alerts: BIPAD's rows, its category and both titles", () => {
  const alerts = parseAlerts(fixture("alerts"));
  assert.equal(alerts.length, 100);
  const salyan = alerts.find((a) => a.id === 46615)!;
  assert.equal(salyan.kind, "river");
  assert.equal(salyan.titleNe, "कालिमाटी-७, सल्यानमा बाढी");
  assert.equal(salyan.expires, Date.parse("2026-12-20T15:05:03.610249+05:45"));
  assert.ok(alerts.every((a) => ["river", "rain", "road", "fire", "pollution"].includes(a.kind)));
  assert.deepEqual(parseAlerts({ results: [] }), []);
  assert.throws(() => parseAlerts({ detail: "Not found." }));
  assert.throws(() => parseAlerts(null));
  assert.equal(parseAlerts({ results: [{ id: 1, title: "x", referenceType: "landslide", startedOn: "2026-12-24T10:00:00+05:45" }] })[0].kind, "other");
});

test("alerts on 24 December: nothing in force but air; the week's floods ended, each place once", () => {
  const s = sortAlerts(parseAlerts(fixture("alerts")), READ);
  assert.deepEqual(s.now, []);
  assert.ok(s.air.length > 0 && s.air.every((a) => a.kind === "pollution" && READ - a.started < NO_END));
  assert.equal(new Set(s.air.map((a) => a.title)).size, s.air.length);
  // Gaurishankar-9 was warned again and again on 18-19 December: listed once, the newest.
  const gauri = s.ended.filter((a) => a.title.includes("Gaurishankar-9"));
  assert.equal(gauri.length, 1);
  const all = parseAlerts(fixture("alerts")).filter((a) => a.title.includes("Gaurishankar-9"));
  assert.ok(all.length > 1);
  assert.equal(gauri[0].started, Math.max(...all.map((a) => a.started)));
  assert.ok(s.ended.some((a) => a.id === 46615));
  // Surkhet's flood warning of 5 November has no end: not in force, and too old to list.
  assert.ok(!s.ended.some((a) => a.title.includes("Chaukune-1")));
});

test("in force: until its end; with no end, for its first day only", () => {
  const ends = alert({ expires: READ + 60_000 });
  const ended = alert({ title: "Flood warning at C-2, D", expires: READ - 60_000 });
  const openFresh = alert({ title: "Heavy Rainfall at E-3, F", kind: "rain", started: READ - NO_END + 60_000 });
  const openOld = alert({ title: "Heavy Rainfall at G-4, H", kind: "rain", started: READ - NO_END - 60_000 });
  const future = alert({ title: "Road closed in I-5, J", kind: "road", started: READ + 60_000 });
  const s = sortAlerts([ends, ended, openFresh, openOld, future], READ);
  assert.deepEqual(s.now.map((a) => a.title), [ends.title, openFresh.title]);
  assert.deepEqual(s.ended.map((a) => a.title), [ended.title, openOld.title]);
  // The newest warning for a place stands for the older ones, also once ended.
  const again = sortAlerts([alert({ expires: READ - 60_000 }), alert({ started: READ - 7_200_000, expires: READ + 60_000 })], READ);
  assert.equal(again.now.length, 0);
  assert.equal(again.ended.length, 1);
});

test("incidents: the day it happened, or the report's day when that is earlier", () => {
  const incidents = parseIncidents(fixture("incidents"));
  assert.equal(incidents.length, 20);
  assert.deepEqual(incidents[0], { id: 97207, title: "Animal Incidents at Haripur Municipality-8", titleNe: "मधेश, सर्लाही, हरिपुर-८ मा जनावर आक्रमण", day: "2026-12-24" });
  const slip = parseIncidents({ results: [{ id: 2, title: "Fire at X-1", incidentOn: "2027-01-24T00:00:00+05:45", reportedOn: "2026-12-24T10:00:00+05:45" }] });
  assert.equal(slip[0].day, "2026-12-24");
  assert.throws(() => parseIncidents({}));
});

test("details: BIPAD's lines as label and value, blanks and None dropped", () => {
  assert.deepEqual(details("Basin:Babai\nElevation:370\nWarning level:None\n\nAQI value is greater than 150"), [
    ["Basin", "Babai"],
    ["Elevation", "370"],
    ["", "AQI value is greater than 150"],
  ]);
});

test("render: Nepal time in the page's digits; BIPAD's text escaped", () => {
  assert.equal(when(Date.parse("2026-12-24T14:39:00Z"), ne), "[2026-12-24], २०:२४");
  assert.equal(when(Date.parse("2026-12-24T18:15:00Z"), en), "[2026-12-25], 00:00");
  assert.equal(esc(`<b a="1">&`), "&lt;b a=&quot;1&quot;&gt;&amp;");
  const html = renderAlerts(sortAlerts([alert({ title: "<script>x</script>", expires: READ + 600_000, description: "Basin:<i>" })], READ), en, READ);
  assert.ok(!html.includes("<script>") && !html.includes("<i>"));
  assert.match(html, /class="band warn">1 warning in force now/);
  assert.match(html, /Basin: &lt;i&gt;/);
});

test("render: an all-clear is said in words, and a source that did not answer is not an all-clear", () => {
  assert.match(renderAlerts(sortAlerts([], READ), ne, READ), /class="band calm"/);
  assert.match(renderAlerts(null, ne, READ), /class="band none"/);
  // An older copy, served while BIPAD is down, says nothing is in force only because it is old.
  assert.match(renderAlerts(sortAlerts([], READ), en, READ, true), /class="band none">No flood, rain, road or fire warning was in force when last read/);
  assert.match(renderIncidents(null, en), /class="band none"/);
  const nepali = renderAlerts(sortAlerts([alert({ titleNe: "क-१, खमा बाढी", expires: READ + 600_000 })], READ), ne, READ);
  assert.match(nepali, /अहिले १ वटा चेतावनी/);
  assert.match(nepali, /क-१, खमा बाढी/);
});

test("render: incidents by day, newest first", () => {
  const html = renderIncidents(parseIncidents(fixture("incidents")), ne);
  assert.ok(html.indexOf("[2026-12-24]") < html.indexOf("[2026-12-23]"));
  assert.match(html, /हरिपुर-८ मा जनावर आक्रमण/);
  // Belbari-8 is reported four times on 23 December, once on the 24th.
  const english = renderIncidents(parseIncidents(fixture("incidents")), en);
  assert.equal(english.split("Fire at Belbari Municipality-8").length - 1, 2);
  assert.match(english, /Fire at Belbari Municipality-8 <span class="count">\(4 reports\)/);
});
