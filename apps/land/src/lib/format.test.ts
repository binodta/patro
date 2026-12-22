import assert from "node:assert/strict";
import { test } from "node:test";
import { amount, grouped } from "./format.ts";

test("lakh-style grouping", () => {
  assert.equal(grouped("5476"), "5,476");
  assert.equal(grouped("72900"), "72,900");
  assert.equal(grouped("107639.1"), "1,07,639.1");
  assert.equal(grouped("12345678"), "1,23,45,678");
  assert.equal(grouped("999"), "999");
});

test("amounts in either language", () => {
  assert.equal(amount(5476, "en"), "5,476");
  assert.equal(amount(508.7370, "ne"), "५०८.७३७");
  assert.equal(amount(0.04694, "en"), "0.0469");
});
