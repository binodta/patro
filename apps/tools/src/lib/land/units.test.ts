import assert from "node:assert/strict";
import { test } from "node:test";
import { fromSqft, hillToSqft, parseAmount, sqftToHill, sqftToTerai, teraiToSqft, toSqft } from "./units.ts";

test("the defining sizes, in square feet", () => {
  assert.equal(toSqft(1, "ropani"), 5476);
  assert.equal(toSqft(1, "aana"), 342.25);
  assert.equal(toSqft(1, "paisa"), 85.5625);
  assert.equal(toSqft(1, "daam"), 21.390625);
  assert.equal(toSqft(1, "bigha"), 72900);
  assert.equal(toSqft(1, "kattha"), 3645);
  assert.equal(toSqft(1, "dhur"), 182.25);
});

test("metric figures come from the international foot", () => {
  assert.equal(fromSqft(5476, "sqm").toFixed(3), "508.737");
  assert.equal(fromSqft(72900, "sqm").toFixed(2), "6772.63");
  assert.equal(fromSqft(3645, "sqm").toFixed(2), "338.63");
  assert.equal(toSqft(1, "hectare").toFixed(1), "107639.1");
});

test("an area splits into ropani-aana-paisa-daam", () => {
  assert.deepEqual(sqftToHill(5476), { ropani: 1, aana: 0, paisa: 0, daam: 0 });
  assert.deepEqual(sqftToHill(hillToSqft({ ropani: 2, aana: 5, paisa: 1, daam: 3 })), { ropani: 2, aana: 5, paisa: 1, daam: 3 });
  // One bigha is 13 ropani 5 aana and a little.
  assert.deepEqual(sqftToHill(72900), { ropani: 13, aana: 5, paisa: 0, daam: 0.04 });
  // A daam that rounds up to 4.00 carries into the paisa.
  assert.deepEqual(sqftToHill(SQFT_PAISA - 0.0001), { ropani: 0, aana: 0, paisa: 1, daam: 0 });
});

test("an area splits into bigha-kattha-dhur", () => {
  assert.deepEqual(sqftToTerai(72900), { bigha: 1, kattha: 0, dhur: 0 });
  assert.deepEqual(sqftToTerai(teraiToSqft({ bigha: 1, kattha: 7, dhur: 12.5 })), { bigha: 1, kattha: 7, dhur: 12.5 });
  // One ropani is about 1 kattha 10 dhur.
  assert.deepEqual(sqftToTerai(5476), { bigha: 0, kattha: 1, dhur: 10.05 });
  // The same area in one unit alone: 1.5 kattha, 30.05 dhur.
  assert.equal(fromSqft(5476, "kattha").toFixed(3), "1.502");
  assert.equal(fromSqft(5476, "dhur").toFixed(2), "30.05");
});

test("typed amounts: either script's digits, commas, or nothing", () => {
  assert.equal(parseAmount("5,476"), 5476);
  assert.equal(parseAmount("५४७६.५"), 5476.5);
  assert.equal(parseAmount(" "), 0);
  assert.ok(Number.isNaN(parseAmount("12a")));
  assert.ok(Number.isNaN(parseAmount("-3")));
});

const SQFT_PAISA = 85.5625;
