import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nextFiscalYear } from "./fiscal.ts";

const range = JSON.parse(readFileSync(new URL("../../../../data/range.json", import.meta.url), "utf8"));

test("a fiscal year ends the day before Shrawan 1", () => {
  assert.equal(nextFiscalYear("2082/83", range), range.years["2083"][3].start_ad);
  assert.match(nextFiscalYear("2083/84", range), /^2027-07-1[5-8]$/);
  assert.throws(() => nextFiscalYear("2083", range));
  assert.throws(() => nextFiscalYear("2090/91", range));
});
