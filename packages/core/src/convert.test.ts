import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { RangeFile } from "./calendar";
import { convertADInput, convertBSInput } from "./convert";

const range = JSON.parse(
  readFileSync(path.join(__dirname, "../../../../data/range.json"), "utf8"),
) as RangeFile;

test("a BS date converts, in either script's digits", () => {
  assert.deepEqual(convertBSInput(range, "2083", 9, "7"), {
    ok: true,
    bs: { year: 2083, month: 9, day: 7 },
    ad: "2026-12-22",
  });
  assert.deepEqual(convertBSInput(range, " २०८३ ", 9, "०७"), convertBSInput(range, "2083", 9, "7"));
});

test("a BS date that does not exist says why", () => {
  assert.deepEqual(convertBSInput(range, "2083", 9, "31"), { ok: false, error: "day-too-large", days: 30 });
  assert.deepEqual(convertBSInput(range, "2083", 9, "0"), { ok: false, error: "day-too-large", days: 30 });
  assert.deepEqual(convertBSInput(range, "2091", 1, "1"), { ok: false, error: "out-of-range" });
  assert.deepEqual(convertBSInput(range, "20a3", 1, "1"), { ok: false, error: "not-a-number" });
  assert.deepEqual(convertBSInput(range, "", 1, "1"), { ok: false, error: "not-a-number" });
});

test("an AD date converts, or is refused outside the range", () => {
  assert.deepEqual(convertADInput(range, "2027-04-14"), {
    ok: true,
    bs: { year: 2084, month: 1, day: 1 },
    ad: "2027-04-14",
  });
  assert.deepEqual(convertADInput(range, "1930-01-01"), { ok: false, error: "out-of-range" });
});
