import assert from "node:assert/strict";
import { test } from "node:test";
import { eventsByDay, LINK_MAX, MY_EVENTS_MAX, mergeEvents, packEvents, readMyEvents, serializeMyEvents, unpackEvents, type MyEvent } from "./myevents";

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
  const many = Array.from({ length: MY_EVENTS_MAX + 5 }, (_, i) => ({ ...a, uid: `m${i}` }));
  const capped = mergeEvents([], many);
  assert.equal(capped.events.length, MY_EVENTS_MAX);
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
