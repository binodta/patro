import assert from "node:assert/strict";
import { test } from "node:test";
import { buy, commissionRate, sell } from "./share.ts";

const near = (a: number, b: number, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} vs ${b}`);

test("the slab a whole amount falls in sets its rate", () => {
  assert.equal(commissionRate(50_000), 0.0036);
  assert.equal(commissionRate(50_001), 0.0033);
  assert.equal(commissionRate(2_000_000), 0.0031);
  assert.equal(commissionRate(20_000_000), 0.0024);
});

test("buy 100 at 500, sell at 700 within a year", () => {
  const b = buy(100, 500); // 50,000: 0.36% = 180, SEBON 7.50, DP 25
  near(b.commission, 180);
  near(b.sebon, 7.5);
  near(b.total, 50_212.5);
  const s = sell(100, 700, b.total, false); // 70,000: 0.33% = 231, SEBON 10.50
  near(s.total, 70_000 - 231 - 10.5 - 25);
  near(s.profit, 69_733.5 - 50_212.5);
  near(s.tax, 19_521 * 0.05);
  near(sell(100, 700, b.total, true).tax, 19_521 * 0.0375);
});

test("no tax on a loss", () => {
  const s = sell(10, 400, 5000, false);
  assert.ok(s.profit < 0);
  assert.equal(s.tax, 0);
  near(s.net, s.total);
});
