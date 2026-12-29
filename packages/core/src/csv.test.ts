import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { RangeFile } from "./calendar";
import { CSV_TEMPLATE, csvEvents, parseEventsCsv, splitCsv } from "./csv";

const range: RangeFile = JSON.parse(readFileSync(path.join(__dirname, "../../../../data/range.json"), "utf8"));

const names = [
  ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कार्तिक", "मंसिर", "पुष", "माघ", "फागुन", "चैत"],
  ["Baishakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"],
];
const d = (year: number, month: number, day: number) => ({ year, month, day });

test("the sample file reads whole", () => {
  const r = parseEventsCsv(CSV_TEMPLATE, names);
  assert.deepEqual(r.problems, []);
  assert.equal(r.events.length, 4);
  assert.deepEqual(r.events[0], { line: 2, title: "Office annual day", start: d(2083, 9, 15), leave: false, yearly: false });
  assert.deepEqual(r.events[1].end, d(2083, 6, 24));
  assert.equal(r.events[1].leave, true);
  assert.equal(r.events[2].time, "10:00");
  assert.equal(r.events[2].endTime, "11:00");
  assert.equal(r.events[2].note, "Room 2");
  assert.deepEqual(r.events[2].start, d(2083, 9, 15));
  assert.equal(r.events[3].yearly, true);
});

test("quotes, a byte-order mark, semicolons and CRLF", () => {
  const rows = splitCsv('\uFEFFtitle;start;note\r\n"Meeting; big";2083/09/15;"said ""hi""\nthen left"\r\nB;2083/09/16;\r\n');
  assert.deepEqual(rows, [
    { line: 1, cells: ["title", "start", "note"] },
    { line: 2, cells: ["Meeting; big", "2083/09/15", 'said "hi"\nthen left'] },
    { line: 4, cells: ["B", "2083/09/16", ""] },
  ]);
});

test("a header in any order, in Nepali, with columns left out", () => {
  const r = parseEventsCsv("मिति,कार्यक्रम,बिदा\n२०८३/०९/१५,कार्यालय दिवस,हो\nपुष २० गते,बैठक,\n", names, 2083);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.events.map((e) => [e.title, e.start, e.leave]), [
    ["कार्यालय दिवस", d(2083, 9, 15), true],
    ["बैठक", d(2083, 9, 20), false],
  ]);
});

test("no header: the columns in order", () => {
  const r = parseEventsCsv("Annual day,2083/09/15\nTrip,2083/10/01,2083/10/03,9:30 am,2:00 pm\n", names);
  assert.equal(r.events.length, 2);
  assert.deepEqual(r.events[1].end, d(2083, 10, 3));
  assert.equal(r.events[1].time, "09:30");
  assert.equal(r.events[1].endTime, "14:00");
});

test("rows it cannot read are named, the rest kept", () => {
  const r = parseEventsCsv("title,start,end,time\n,2083/09/15\nA,\nB,tomorrow\nC,2083/09/15,someday\nD,2083/09/15,,25:00\nE,2083/09/15\n\n", names);
  assert.deepEqual(r.problems, [
    { line: 2, problem: "no-title" },
    { line: 3, problem: "no-date" },
    { line: 4, problem: "bad-date" },
    { line: 5, problem: "bad-end" },
    { line: 6, problem: "bad-time" },
  ]);
  assert.deepEqual(r.events.map((e) => e.title), ["E"]);
});

test("rows become events as the form makes them", () => {
  const { events, bad } = csvEvents(range, parseEventsCsv(CSV_TEMPLATE, names).events, "P");
  assert.deepEqual(bad, []);
  const annual = events.find((e) => e.title === "Office annual day")!;
  assert.equal(annual.start, "2026-12-30");
  assert.equal(annual.end, "2026-12-30");
  assert.equal(annual.imported, true);
  const leave = events.find((e) => e.title === "Dashain leave")!;
  assert.deepEqual([leave.start, leave.end, leave.leave], ["2026-10-06", "2026-10-10", true]);
  const meeting = events.find((e) => e.title === "Board meeting")!;
  assert.deepEqual([meeting.time, meeting.endTime, meeting.description], ["10:00", "11:00", "Room 2"]);
  // Ten years of the birthday, never past the data, each labelled from BS 2085.
  const bday = events.filter((e) => e.title === "Ama's birthday");
  assert.equal(bday.length, Math.min(10, range.last_year - 2083 + 1));
  assert.ok(bday.every((e) => e.series === bday[0].series));
  assert.equal(bday[0].description, undefined);
  assert.equal(bday.find((e) => e.uid.startsWith("2085-"))?.description, "P");
});

test("the same file twice makes the same ids, so a second import updates", () => {
  const a = csvEvents(range, parseEventsCsv(CSV_TEMPLATE, names).events, "P").events.map((e) => e.uid);
  const b = csvEvents(range, parseEventsCsv(CSV_TEMPLATE, names).events, "P").events.map((e) => e.uid);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, a.length);
});

test("days not in the calendar, or a last day before the first, are left out by line", () => {
  const rows = parseEventsCsv("title,start,end\nA,2083/09/32\nB,2083/09/15,2083/09/10\nC,2083/01/01,2084/06/01\nD,1980/01/01\nE,2083/09/15\n", names).events;
  const r = csvEvents(range, rows, "P");
  assert.deepEqual(r.bad, [2, 3, 4, 5]);
  assert.deepEqual(r.events.map((e) => e.title), ["E"]);
});
