import assert from "node:assert/strict";
import { test } from "node:test";
import { takeHome } from "./salary.ts";

const base = { allowances: 0, cit: 0, lifeInsurance: 0, healthInsurance: 0, festival: true, woman: false };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);

test("SSF: 11% from the pay, 20% from the employer, no 1% tax", () => {
  const r = takeHome({ ...base, basic: 50_000, allowances: 10_000, scheme: "ssf" });
  assert.equal(r.grossYear, 770_000); // 12 months and one month's basic at Dashain
  assert.equal(r.employeeMonth, 5_500);
  assert.equal(r.employerMonth, 10_000);
  // The employer's 120,000 is income, and all 186,000 paid in is deducted.
  assert.equal(r.tax.taxable, 770_000 + 120_000 - 186_000);
  assert.equal(r.tax.tax, 0);
  assert.equal(r.takeHomeMonth, 54_500);
  assert.equal(r.costYear, 890_000);
});

test("SSF above the first slab", () => {
  const r = takeHome({ ...base, basic: 100_000, allowances: 50_000, scheme: "ssf" });
  assert.equal(r.tax.taxable, 2_140_000 - 372_000);
  assert.equal(r.tax.tax, 50_000 + 53_600);
  near(r.takeHomeMonth, 150_000 - 11_000 - 103_600 / 12);
  assert.equal(r.takeHomeYear, 1_900_000 - 132_000 - 103_600);
});

test("provident fund: 10% and 10%, the employer's 8.33% gratuity, and the 1% tax", () => {
  const r = takeHome({ ...base, basic: 40_000, scheme: "pf", festival: false });
  assert.equal(r.employeeMonth, 4_000);
  near(r.employerMonth, 7_332);
  near(r.gratuityMonth, 3_332);
  near(r.tax.taxable, 432_000);
  near(r.tax.tax, 4_320);
});

test("no fund: all pay is taxed, CIT is deducted up to a third of income", () => {
  const r = takeHome({ ...base, basic: 30_000, allowances: 20_000, scheme: "none", cit: 25_000, festival: false });
  // 600,000 income; CIT 300,000 is capped at a third, 200,000.
  assert.equal(r.tax.taxable, 400_000);
  assert.equal(r.tax.tax, 4_000);
  near(r.takeHomeMonth, 50_000 - 25_000 - 4_000 / 12);
});
