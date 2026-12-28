import assert from "node:assert/strict";
import { test } from "node:test";
import { eventsByDay, leaveDaysUsed, readLeave, LINK_MAX, MY_EVENTS_MAX, mergeEvents, packEvents, readMyEvents, serializeMyEvents, unpackEvents, type MyEvent } from "./myevents";

const a: MyEvent = { uid: "a", title: "Leave", start: "2027-01-02", end: "2027-01-04" };
const b: MyEvent = { uid: "b", title: "Meeting", start: "2027-01-03", end: "2027-01-03", time: "10:00", endTime: "11:00" };

test("the store reads back what it wrote, sorted, and nothing malformed", () => {
  assert.deepEqual(readMyEvents(serializeMyEvents([b, a])), [a, b]);
  assert.deepEqual(readMyEvents(null), []);
  assert.deepEqual(readMyEvents("{not json"), []);
  assert.deepEqual(readMyEvents(JSON.stringify({ v: 2, events: [a] })), []);
  const bad = [{ uid: 1 }, { ...a, start: "2027-1-2" }, { ...a, end: "2026-01-01" }, { ...b, time: "25:00" }, null, "x"];
  assert.deepEqual(readMyEvents(JSON.stringify({ v: 1, events: bad })), [{ uid: "b", title: "Meeting", start: "2027-01-03", end: "2027-01-03" }]);
});

test("merging replaces by uid and caps the list", () => {
  const r = mergeEvents([a], [{ ...a, title: "Leave (new)" }, b]);
  assert.equal(r.added, 1);
  assert.equal(r.updated, 1);
  assert.equal(r.events[0].title, "Leave (new)");
  const many = Array.from({ length: MY_EVENTS_MAX }, (_, i) => ({ ...a, uid: `m${i}`, start: "2020-01-01", end: `2020-01-${String((i % 28) + 1).padStart(2, "0")}` }));
  const capped = mergeEvents(many, [b]);
  assert.equal(capped.events.length, MY_EVENTS_MAX);
  assert.equal(capped.dropped, 1);
  assert.ok(capped.events.some((e) => e.uid === "b"), "the new event is kept");
});

test("events are spread over each of their days in a month", () => {
  const days = eventsByDay([a, b], "2027-01-03", "2027-01-31");
  assert.deepEqual([...days.keys()], ["2027-01-03", "2027-01-04"]);
  assert.deepEqual(days.get("2027-01-03")?.map((e) => e.uid), ["a", "b"]);
});

test("a share link carries events in its fragment and reads back", () => {
  const frag = packEvents([a, { ...b, title: "बैठक, कार्यालय", location: "Office" }]);
  assert.match(frag, /^e=[A-Za-z0-9_-]+$/);
  const back = unpackEvents("#" + frag);
  assert.deepEqual(
    back.map(({ uid, ...rest }) => rest),
    [
      { title: "Leave", start: "2027-01-02", end: "2027-01-04" },
      { title: "बैठक, कार्यालय", start: "2027-01-03", end: "2027-01-03", time: "10:00", endTime: "11:00", location: "Office" },
    ],
  );
  // The same link gives the same uids, so opening it twice adds nothing twice.
  assert.deepEqual(unpackEvents(frag).map((e) => e.uid), back.map((e) => e.uid));
});

test("a broken or hostile link gives nothing", () => {
  assert.deepEqual(unpackEvents(""), []);
  assert.deepEqual(unpackEvents("#e=!!!"), []);
  assert.deepEqual(unpackEvents("#e=" + Buffer.from('{"a":1}').toString("base64url")), []);
  assert.deepEqual(unpackEvents("#e=" + Buffer.from('[["x","2027-13-01"],[1,2,3],["<b>ok</b>","2027-01-01"]]').toString("base64url")).map((e) => e.title), ["<b>ok</b>"]);
  const many = Array.from({ length: LINK_MAX + 10 }, (_, i) => ({ ...a, uid: String(i) }));
  assert.equal(unpackEvents(packEvents(many)).length, LINK_MAX);
});

test("leave days: each day once, days off left out, only leave events", () => {
  const l1: MyEvent = { uid: "l1", title: "Leave", start: "2027-01-08", end: "2027-01-11", leave: true }; // Fri to Mon
  const l2: MyEvent = { uid: "l2", title: "Leave again", start: "2027-01-11", end: "2027-01-12", leave: true };
  const saturday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay() === 6;
  assert.equal(leaveDaysUsed([l1, l2, a], "2027-01-01", "2027-12-31"), 5);
  assert.equal(leaveDaysUsed([l1, l2, a], "2027-01-01", "2027-12-31", saturday), 4);
  assert.equal(leaveDaysUsed([l1], "2027-01-10", "2027-12-31"), 2);
  assert.deepEqual(readLeave('{"days":18,"startMonth":4}'), { days: 18, startMonth: 4 });
  assert.equal(readLeave('{"days":0}'), null);
  assert.equal(readLeave("nope"), null);
  assert.equal(readMyEvents(serializeMyEvents([l1]))[0].leave, true);
});
