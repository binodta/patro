import assert from "node:assert/strict";
import { test } from "node:test";
import { clockAt, difference, isSummer, offsetAt, PLACES } from "./time.ts";

const place = (id: string) => PLACES.find((p) => p.id === id)!;

test("fixed offsets from Nepal", () => {
  assert.equal(difference(place("qatar").offset), "−2:45");
  assert.equal(difference(place("korea").offset), "+3:15");
  assert.equal(difference(place("india").offset), "−0:15");
});

test("daylight saving switches, 2026", () => {
  const ny = place("newyork");
  // US: 8 March 2026 07:00 UTC on, 1 November 06:00 UTC off.
  assert.equal(isSummer(ny, Date.UTC(2026, 2, 8, 6, 59)), false);
  assert.equal(isSummer(ny, Date.UTC(2026, 2, 8, 7, 0)), true);
  assert.equal(isSummer(ny, Date.UTC(2026, 10, 1, 5, 59)), true);
  assert.equal(isSummer(ny, Date.UTC(2026, 10, 1, 6, 0)), false);
  const uk = place("uk");
  // EU: 29 March and 25 October 2026, 01:00 UTC.
  assert.equal(isSummer(uk, Date.UTC(2026, 2, 29, 0, 59)), false);
  assert.equal(isSummer(uk, Date.UTC(2026, 2, 29, 1, 0)), true);
  assert.equal(isSummer(uk, Date.UTC(2026, 9, 25, 1, 0)), false);
  const syd = place("sydney");
  // NSW: off 5 April 2026 03:00 local (4 April 16:00 UTC), on 4 October 02:00 local (3 October 16:00 UTC).
  assert.equal(isSummer(syd, Date.UTC(2026, 3, 4, 15, 59)), true);
  assert.equal(isSummer(syd, Date.UTC(2026, 3, 4, 16, 0)), false);
  assert.equal(isSummer(syd, Date.UTC(2026, 9, 3, 15, 59)), false);
  assert.equal(isSummer(syd, Date.UTC(2026, 9, 3, 16, 0)), true);
  assert.equal(offsetAt(syd, Date.UTC(2026, 11, 22)), 660);
});

test("the clock and day across the date line", () => {
  // 22 Dec 2026, 20:00 in Nepal = 14:15 UTC.
  const utc = Date.UTC(2026, 11, 22, 14, 15);
  assert.deepEqual(clockAt(utc, 540), { h: 23, m: 15, dayShift: 0 });
  assert.deepEqual(clockAt(utc, 660), { h: 1, m: 15, dayShift: 1 });
  assert.deepEqual(clockAt(utc, -300), { h: 9, m: 15, dayShift: 0 });
  assert.deepEqual(clockAt(Date.UTC(2026, 11, 22, 18, 30), -300), { h: 13, m: 30, dayShift: -1 });
});
