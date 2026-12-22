import assert from "node:assert/strict";
import { test } from "node:test";
import { band, bmi, feetToCm, normalRange } from "./bmi.ts";

test("BMI and its band", () => {
  assert.equal(Math.round(bmi(70, 170) * 10) / 10, 24.2);
  assert.equal(band(24.2), "normal");
  assert.equal(band(18.4), "under");
  assert.equal(band(27), "over");
  assert.equal(band(30), "obese");
  assert.equal(Math.round(feetToCm(5, 7) * 10) / 10, 170.2);
  assert.deepEqual(normalRange(170).map(Math.round), [53, 72]);
});
