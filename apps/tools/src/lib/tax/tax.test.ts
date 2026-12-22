import assert from "node:assert/strict";
import { test } from "node:test";
import { incomeTax } from "./tax.ts";

const none = { retirement: 0, lifeInsurance: 0, healthInsurance: 0, ssf: false, woman: false };

test("the slabs", () => {
  assert.equal(incomeTax({ ...none, income: 800_000 }).tax, 8_000);
  assert.equal(incomeTax({ ...none, income: 1_000_000 }).tax, 10_000);
  // 10,000 + 10% of 5 lakh + 20% of 10 lakh + 27% of 15 lakh + 29% of 10 lakh
  assert.equal(incomeTax({ ...none, income: 5_000_000 }).tax, 10_000 + 50_000 + 200_000 + 405_000 + 290_000);
});

test("SSF waives the 1%; a woman's rebate is 10% of the tax", () => {
  assert.equal(incomeTax({ ...none, income: 900_000, ssf: true }).tax, 0);
  assert.equal(incomeTax({ ...none, income: 1_200_000, ssf: true }).tax, 20_000);
  assert.equal(incomeTax({ ...none, income: 1_200_000, woman: true }).tax, 27_000);
});

test("deductions are capped", () => {
  // Retirement: the lower of 5 lakh, a third of income, and what was paid.
  assert.equal(incomeTax({ ...none, income: 900_000, retirement: 600_000 }).deductions, 300_000);
  assert.equal(incomeTax({ ...none, income: 3_000_000, retirement: 600_000 }).deductions, 500_000);
  assert.equal(incomeTax({ ...none, income: 2_000_000, lifeInsurance: 90_000, healthInsurance: 50_000 }).deductions, 60_000);
  assert.equal(incomeTax({ ...none, income: 100_000, retirement: 0, lifeInsurance: 200_000 }).taxable, 60_000);
});
