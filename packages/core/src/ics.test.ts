import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeText, expandRule, foldLine, parseIcs, unescapeText, writeIcs, type IcsEvent } from "./ics";

const now = new Date("2026-12-28T10:00:00Z");
const leave: IcsEvent = { uid: "a1@400bc.com", title: "बिदा: घर, जाने; \\ यात्रा", start: "2026-12-30", end: "2027-01-01" };
const meeting: IcsEvent = { uid: "b2@400bc.com", title: "Board meeting", start: "2027-01-05", end: "2027-01-05", time: "10:30", endTime: "12:00", location: "Office, 3rd floor" };

/** The unfolded lines of a file, without the CRLFs. */
const unfold = (s: string) => s.replace(/\r\n[ \t]/g, "").split("\r\n").filter(Boolean);

test("every line ends in CRLF and the file is one calendar", () => {
  const ics = writeIcs([leave], { now });
  assert.ok(ics.endsWith("\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "no bare LF");
  const lines = unfold(ics);
  assert.equal(lines[0], "BEGIN:VCALENDAR");
  assert.equal(lines.at(-1), "END:VCALENDAR");
  assert.ok(lines.includes("VERSION:2.0"));
  assert.ok(lines.some((l) => l.startsWith("PRODID:")));
});

test("an all-day event is a DATE, and DTEND is the day after the last day", () => {
  const lines = unfold(writeIcs([leave], { now }));
  assert.ok(lines.includes("DTSTART;VALUE=DATE:20261230"));
  assert.ok(lines.includes("DTEND;VALUE=DATE:20270102"));
  const one = unfold(writeIcs([{ ...leave, end: leave.start }], { now }));
  assert.ok(one.includes("DTEND;VALUE=DATE:20261231"));
});

test("a timed event is written in UTC from Nepal time (+05:45)", () => {
  const lines = unfold(writeIcs([meeting], { now }));
  assert.ok(lines.includes("DTSTART:20270105T044500Z"));
  assert.ok(lines.includes("DTEND:20270105T061500Z"));
  // No end time: one hour.
  const short = unfold(writeIcs([{ ...meeting, endTime: undefined }], { now }));
  assert.ok(short.includes("DTEND:20270105T054500Z"));
  // An end before the start is one hour too.
  const odd = unfold(writeIcs([{ ...meeting, endTime: "09:00" }], { now }));
  assert.ok(odd.includes("DTEND:20270105T054500Z"));
  // Just after Nepal midnight is the day before in UTC.
  const early = unfold(writeIcs([{ ...meeting, time: "00:30", endTime: "01:00" }], { now }));
  assert.ok(early.includes("DTSTART:20270104T184500Z"));
});

test("UID and DTSTAMP are on every event", () => {
  const lines = unfold(writeIcs([leave, meeting], { now }));
  assert.deepEqual(lines.filter((l) => l.startsWith("UID:")), ["UID:a1@400bc.com", "UID:b2@400bc.com"]);
  assert.deepEqual(lines.filter((l) => l.startsWith("DTSTAMP:")), ["DTSTAMP:20261228T100000Z", "DTSTAMP:20261228T100000Z"]);
});

test("text is escaped, and read back the same", () => {
  assert.equal(escapeText("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne");
  assert.equal(unescapeText(escapeText("a,b;c\\d\ne")), "a,b;c\\d\ne");
  const lines = unfold(writeIcs([leave], { now }));
  assert.ok(lines.includes("SUMMARY:बिदा: घर\\, जाने\\; \\\\ यात्रा"));
  assert.ok(unfold(writeIcs([meeting], { now })).includes("LOCATION:Office\\, 3rd floor"));
});

test("lines fold at 75 octets, never inside a UTF-8 character", () => {
  const long = "SUMMARY:" + "दशैं बिदा ".repeat(20);
  const folded = foldLine(long);
  for (const part of folded.split("\r\n")) assert.ok(Buffer.byteLength(part, "utf8") <= 75, part);
  assert.equal(folded.replace(/\r\n /g, ""), long);
  // Each piece is whole UTF-8: decoding it alone changes nothing.
  for (const part of folded.split("\r\n")) assert.equal(Buffer.from(part, "utf8").toString("utf8"), part);
  assert.equal(foldLine("SHORT:x"), "SHORT:x");
  const ascii = foldLine("X:" + "a".repeat(200));
  assert.deepEqual(ascii.split("\r\n").map((p) => Buffer.byteLength(p)), [75, 75, 54]);
});

test("invalid events are left out", () => {
  const lines = unfold(writeIcs([{ ...leave, title: "  " }, { ...leave, start: "2027-02-30", end: "2027-02-30" }, { ...leave, end: "2026-12-01" }], { now }));
  assert.ok(!lines.includes("BEGIN:VEVENT"));
});

test("what it writes reads back as the same events", () => {
  const { events, skipped } = parseIcs(writeIcs([leave, meeting], { now }));
  assert.equal(skipped, 0);
  assert.deepEqual(events, [
    { uid: "a1@400bc.com", title: leave.title, start: "2026-12-30", end: "2027-01-01" },
    { uid: "b2@400bc.com", title: "Board meeting", start: "2027-01-05", end: "2027-01-05", time: "10:30", endTime: "12:00", location: "Office, 3rd floor" },
  ]);
});

// What other calendars export, written by hand from their documented shapes.
const google = [
  "BEGIN:VCALENDAR",
  "PRODID:-//Google Inc//Google Calendar 70.9054//EN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTSTART:20270110T033000Z",
  "DTEND:20270110T043000Z",
  "UID:g1@google.com",
  "SUMMARY:Stand-up",
  "BEGIN:VALARM",
  "ACTION:DISPLAY",
  "DESCRIPTION:This is an event reminder",
  "TRIGGER:-P0DT0H10M0S",
  "END:VALARM",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270115",
  "DTEND;VALUE=DATE:20270116",
  "UID:g2@google.com",
  "SUMMARY:Maghe Sankranti",
  "STATUS:CONFIRMED",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270120",
  "UID:g3@google.com",
  "SUMMARY:Cancelled thing",
  "STATUS:CANCELLED",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

test("a Google export: UTC times, all-day dates, alarms and cancelled events", () => {
  const { events, skipped } = parseIcs(google);
  assert.equal(skipped, 1);
  assert.deepEqual(events, [
    { uid: "g1@google.com", title: "Stand-up", start: "2027-01-10", end: "2027-01-10", time: "09:15", endTime: "10:15" },
    { uid: "g2@google.com", title: "Maghe Sankranti", start: "2027-01-15", end: "2027-01-15" },
  ]);
});

const outlook = [
  "BEGIN:VCALENDAR",
  "PRODID:-//Microsoft Corporation//Outlook 16.0 MIMEDIR//EN",
  "VERSION:2.0",
  "BEGIN:VTIMEZONE",
  "TZID:Nepal Standard Time",
  "BEGIN:STANDARD",
  "DTSTART:16010101T000000",
  "TZOFFSETFROM:+0545",
  "TZOFFSETTO:+0545",
  "END:STANDARD",
  "END:VTIMEZONE",
  "BEGIN:VEVENT",
  'DTSTART;TZID="Nepal Standard Time":20270201T140000',
  'DTEND;TZID="Nepal Standard Time":20270201T153000',
  "SUMMARY;LANGUAGE=en-us:Review",
  "UID:040000008200E00074C5B7101A82E008",
  "DESCRIPTION:Line one\\nLine two",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

test("an Outlook export: Windows zone names, quoted parameters, LANGUAGE", () => {
  const { events } = parseIcs(outlook);
  assert.deepEqual(events, [
    { uid: "040000008200E00074C5B7101A82E008", title: "Review", description: "Line one\nLine two", start: "2027-02-01", end: "2027-02-01", time: "14:00", endTime: "15:30" },
  ]);
});

test("other zones are converted to Nepal time, daylight saving included", () => {
  const ny = (day: string) =>
    parseIcs(["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:x", `DTSTART;TZID=America/New_York:${day}T090000`, "DURATION:PT1H", "SUMMARY:Call", "END:VEVENT", "END:VCALENDAR"].join("\n")).events[0];
  // 09:00 EST (−5) is 19:45 in Nepal; 09:00 EDT (−4) is 18:45.
  assert.equal(ny("20270115").time, "19:45");
  assert.equal(ny("20270715").time, "18:45");
  assert.equal(ny("20270715").endTime, "19:45");
});

test("a custom zone falls back to its VTIMEZONE offsets", () => {
  const ics = ["BEGIN:VCALENDAR", "BEGIN:VTIMEZONE", "TZID:My Office", "BEGIN:STANDARD", "TZOFFSETTO:+0530", "END:STANDARD", "END:VTIMEZONE", "BEGIN:VEVENT", "UID:c", "DTSTART;TZID=My Office:20270301T100000", "SUMMARY:x", "END:VEVENT", "END:VCALENDAR"].join("\n");
  assert.equal(parseIcs(ics).events[0].time, "10:15");
});

test("floating times are Nepal time; LF line ends, folding with tabs, a BOM", () => {
  const ics = "\uFEFFBEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:f\nDTSTART:20270301T080000\nSUMMARY:Long\n\t title\nEND:VEVENT\nEND:VCALENDAR";
  assert.deepEqual(parseIcs(ics).events[0], { uid: "f", title: "Long title", start: "2027-03-01", end: "2027-03-01", time: "08:00" });
});

test("a messy file: no UID, no SUMMARY, junk lines, a bad date, an unclosed event", () => {
  const ics = ["garbage line", "BEGIN:VCALENDAR", "BEGIN:VEVENT", "DTSTART;VALUE=DATE:20270405", "END:VEVENT", "BEGIN:VEVENT", "DTSTART:2027-04-05", "SUMMARY:bad", "END:VEVENT", "BEGIN:VEVENT", "DTSTART:20270230", "END:VEVENT", "BEGIN:VEVENT", "SUMMARY:open"].join("\n");
  const { events, skipped } = parseIcs(ics);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, "(no title)");
  assert.match(events[0].uid, /@400bc\.com$/);
  assert.equal(skipped, 2);
  assert.deepEqual(parseIcs("").events, []);
  assert.deepEqual(parseIcs("not a calendar at all").events, []);
});

test("an all-day event with no DTEND is one day; DURATION P3D is three", () => {
  const ics = ["BEGIN:VEVENT", "UID:d", "DTSTART;VALUE=DATE:20270501", "DURATION:P3D", "SUMMARY:x", "END:VEVENT"].join("\n");
  assert.equal(parseIcs(ics).events[0].end, "2027-05-03");
});

test("a timed event ending at midnight ends on its own day", () => {
  const ics = ["BEGIN:VEVENT", "UID:m", "DTSTART:20270501T180000", "DTEND:20270502T000000", "SUMMARY:x", "END:VEVENT"].join("\n");
  const e = parseIcs(ics).events[0];
  assert.equal(e.end, "2027-05-01");
  assert.equal(e.endTime, "00:00");
});

test("repeats: weekly, monthly by weekday, yearly, COUNT, UNTIL, EXDATE", () => {
  assert.deepEqual(expandRule("2027-01-04", "FREQ=WEEKLY;BYDAY=MO,WE;COUNT=4", "2020-01-01", "2030-01-01"), ["2027-01-04", "2027-01-06", "2027-01-11", "2027-01-13"]);
  assert.deepEqual(expandRule("2027-01-01", "FREQ=MONTHLY;BYDAY=-1FR;COUNT=3", "2020-01-01", "2030-01-01"), ["2027-01-29", "2027-02-26", "2027-03-26"]);
  assert.deepEqual(expandRule("2027-01-31", "FREQ=MONTHLY;COUNT=3", "2020-01-01", "2030-01-01"), ["2027-01-31", "2027-03-31", "2027-05-31"]);
  assert.deepEqual(expandRule("2024-02-29", "FREQ=YEARLY;UNTIL=20330101", "2020-01-01", "2040-01-01"), ["2024-02-29", "2028-02-29", "2032-02-29"]);
  assert.deepEqual(expandRule("2027-01-01", "FREQ=DAILY;INTERVAL=10;UNTIL=20270201T000000Z", "2020-01-01", "2030-01-01"), ["2027-01-01", "2027-01-11", "2027-01-21", "2027-01-31"]);
  assert.deepEqual(expandRule("2027-11-01", "FREQ=YEARLY;BYMONTH=11;BYDAY=4TH;COUNT=2", "2020-01-01", "2030-01-01"), ["2027-11-25", "2028-11-23"]);
  assert.equal(expandRule("2027-01-01", "FREQ=MONTHLY;BYSETPOS=1;BYDAY=MO", "2020-01-01", "2030-01-01"), null);
  assert.equal(expandRule("2027-01-01", "FREQ=HOURLY", "2020-01-01", "2030-01-01"), null);

  const ics = [
    "BEGIN:VEVENT",
    "UID:r",
    "DTSTART:20270104T030000Z",
    "DURATION:PT30M",
    "RRULE:FREQ=WEEKLY;COUNT=4",
    "EXDATE:20270111T030000Z",
    "SUMMARY:Weekly",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:r",
    "RECURRENCE-ID:20270118T030000Z",
    "DTSTART:20270118T050000Z",
    "DURATION:PT30M",
    "SUMMARY:Weekly (moved)",
    "END:VEVENT",
  ].join("\n");
  const { events } = parseIcs(ics);
  assert.deepEqual(
    events.map((e) => [e.start, e.time, e.title]),
    [
      ["2027-01-04", "08:45", "Weekly"],
      ["2027-01-18", "10:45", "Weekly (moved)"],
      ["2027-01-25", "08:45", "Weekly"],
    ],
  );
  assert.equal(new Set(events.map((e) => e.uid)).size, 3);
});

test("an unknown rule keeps only the first date, and says so", () => {
  const ics = ["BEGIN:VEVENT", "UID:u", "DTSTART;VALUE=DATE:20270101", "RRULE:FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR", "SUMMARY:x", "END:VEVENT"].join("\n");
  const r = parseIcs(ics);
  assert.equal(r.events.length, 1);
  assert.equal(r.repeatsCut, 1);
});

test("the window and the cap", () => {
  const ics = ["BEGIN:VEVENT", "UID:w", "DTSTART;VALUE=DATE:20000101", "RRULE:FREQ=DAILY", "SUMMARY:Every day", "END:VEVENT"].join("\n");
  const r = parseIcs(ics, { from: "2027-01-01", to: "2027-01-31", max: 10 });
  assert.equal(r.events.length, 10);
  assert.equal(r.truncated, true);
  assert.equal(r.events[0].start, "2027-01-01");
  const all = parseIcs(ics, { from: "2027-01-01", to: "2027-01-31" });
  assert.equal(all.events.length, 31);
});

test("a credit line and URL go on every event, and are dropped when read back", () => {
  const ics = writeIcs([leave, { ...meeting, description: "Bring the report" }], { now, credit: "Made with 400bc.com/ics, the Nepali calendar", url: "https://400bc.com/ics" });
  const lines = unfold(ics);
  assert.ok(lines.includes("DESCRIPTION:Made with 400bc.com/ics\\, the Nepali calendar"));
  assert.ok(lines.includes("DESCRIPTION:Bring the report\\n\\nMade with 400bc.com/ics\\, the Nepali calendar"));
  assert.equal(lines.filter((l) => l === "URL:https://400bc.com/ics").length, 2);
  const back = parseIcs(ics).events;
  assert.equal(back[0].description, undefined);
  assert.equal(back[1].description, "Bring the report");
  assert.ok(!unfold(writeIcs([leave], { now, url: "javascript:alert(1)" })).some((l) => l.startsWith("URL:")));
});

test("a long repeat keeps the dates around now, and says it was cut", () => {
  const ics = ["BEGIN:VEVENT", "UID:s", "DTSTART;VALUE=DATE:20230101", "RRULE:FREQ=DAILY", "SUMMARY:Stand-up", "END:VEVENT"].join("\n");
  const r = parseIcs(ics, { from: "1935-04-13", to: "2034-04-13", focus: "2026-12-28" });
  assert.equal(r.events.length, 1000);
  assert.equal(r.repeatsCut, 1);
  assert.ok(r.events.some((e) => e.start === "2026-12-28"));
  assert.equal(r.events[0].start, "2026-10-29");
});

test("UNTIL as an instant: a date after it is not kept", () => {
  // 20:00 New York each day; UNTIL is Dec 30 20:00 New York (01:00 UTC Dec 31).
  const ics = ["BEGIN:VEVENT", "UID:u2", "DTSTART;TZID=America/New_York:20261228T200000", "RRULE:FREQ=DAILY;UNTIL=20261231T010000Z", "SUMMARY:x", "END:VEVENT"].join("\n");
  assert.equal(parseIcs(ics).events.length, 3);
  const early = ["BEGIN:VEVENT", "UID:u3", "DTSTART:20270101T100000", "RRULE:FREQ=DAILY;UNTIL=20270103T000000", "SUMMARY:x", "END:VEVENT"].join("\n");
  assert.equal(parseIcs(early).events.length, 2);
});

test("events outside the window are counted", () => {
  const ics = ["BEGIN:VEVENT", "UID:o", "DTSTART;VALUE=DATE:19200101", "SUMMARY:x", "END:VEVENT", "BEGIN:VEVENT", "UID:i", "DTSTART;VALUE=DATE:20270101", "SUMMARY:y", "END:VEVENT"].join("\n");
  const r = parseIcs(ics, { from: "1935-01-01", to: "2034-01-01" });
  assert.equal(r.events.length, 1);
  assert.equal(r.outside, 1);
});
