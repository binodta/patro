import assert from "node:assert/strict";
import { test } from "node:test";
import { fixedDeposit, vat } from "./money.ts";

const near = (a: number, b: number, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} vs ${b}`);

test("VAT both ways", () => {
  const add = vat(1000, false);
  near(add.vat, 130);
  near(add.gross, 1130);
  const remove = vat(1130, true);
  near(remove.net, 1000);
  near(remove.vat, 130);
});

test("a fixed deposit: 1 lakh at 8% for a year", () => {
  // Interest paid out: 8,000, less 6% = 7,520.
  const out = fixedDeposit({ principal: 100_000, annualRate: 8, months: 12, payout: 4, reinvest: false });
  near(out.interest, 8000);
  near(out.tax, 480);
  near(out.maturity, 107_520);
  // Reinvested quarterly: each quarter's 2% less tax is added.
  const grow = fixedDeposit({ principal: 100_000, annualRate: 8, months: 12, payout: 4, reinvest: true });
  near(grow.maturity, 100_000 * (1 + 0.02 * 0.94) ** 4);
  // A part-quarter: 13 months pays a third of a quarter at the end.
  near(fixedDeposit({ principal: 100_000, annualRate: 8, months: 13, payout: 4, reinvest: false }).interest, 8000 + 2000 / 3);
});
