import assert from "node:assert/strict";
import { test } from "node:test";
import { evTax, fuelTax } from "./tax.ts";

test("bikes by cc, at each Act's band edges", () => {
  assert.equal(fuelTax("bagmati", "bike", 125), 3000);
  assert.equal(fuelTax("bagmati", "bike", 126), 5000);
  assert.equal(fuelTax("bagmati", "bike", 250), 12000);
  assert.equal(fuelTax("koshi", "bike", 160), 6500);
  assert.equal(fuelTax("madhesh", "bike", 160), 5000);
  assert.equal(fuelTax("karnali", "bike", 1000), 20000);
});

test("cars by cc", () => {
  assert.equal(fuelTax("bagmati", "car", 1500), 25000);
  assert.equal(fuelTax("koshi", "car", 1800), 32000);
  assert.equal(fuelTax("madhesh", "car", 4000), 60000);
  assert.equal(fuelTax("karnali", "car", 999), 21000);
});

test("electric vehicles", () => {
  assert.equal(evTax("bagmati", "bike", 1200), 2500);
  assert.equal(evTax("bagmati", "car", 100_000), 15000);
  assert.equal(evTax("lumbini", "bike", 400), 0);
  assert.equal(evTax("lumbini", "car", 100_000), 17000 * 0.8); // 20% off a private EV
  assert.equal(evTax("karnali", "car", 30_000), 10000);
  assert.equal(evTax("madhesh", "bike", 300_000), 3000); // by price
});
