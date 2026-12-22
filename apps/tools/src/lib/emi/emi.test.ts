import assert from "node:assert/strict";
import { test } from "node:test";
import { emi, schedule } from "./emi.ts";

test("the instalment", () => {
  // 50 lakh at 10% over 20 years: the standard formula gives 48,251.08.
  assert.equal(emi({ principal: 5_000_000, annualRate: 10, months: 240 }).toFixed(2), "48251.08");
  assert.equal(emi({ principal: 120_000, annualRate: 0, months: 12 }), 10_000);
});

test("the schedule pays the loan off exactly", () => {
  const loan = { principal: 1_000_000, annualRate: 12, months: 30 };
  const rows = schedule(loan);
  assert.equal(rows.length, 3);
  assert.equal(rows.at(-1)!.balance, 0);
  const paid = rows.reduce((s, r) => s + r.principal, 0);
  assert.ok(Math.abs(paid - 1_000_000) < 1e-6);
  const interest = rows.reduce((s, r) => s + r.interest, 0);
  assert.ok(Math.abs(interest - (emi(loan) * 30 - 1_000_000)) < 1e-6);
});
