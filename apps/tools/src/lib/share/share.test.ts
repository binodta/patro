import assert from "node:assert/strict";
import { test } from "node:test";
import { adjustedPrice, allotmentChance, buy, commissionRate, sell } from "./share.ts";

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

test("bonus and right price adjustment", () => {
  near(adjustedPrice(600, 20, 0), 500);
  near(adjustedPrice(390, 0, 25), 332);
  // Both: right first, (600 + 50) / 1.5, then bonus / 1.1.
  near(adjustedPrice(600, 10, 50), 393.94);
});

test("an IPO's chance of allotment", () => {
  // 10 lakh units in lots of 10 among 5 lakh applicants: 1 in 5.
  near(allotmentChance(1_000_000, 500_000), 0.2);
  assert.equal(allotmentChance(1_000_000, 50_000), 1);
});

test("a broker charges at least Rs 10 for a trade", () => {
  near(buy(10, 100).commission, 10); // 0.36% of 1,000 is 3.60
  near(sell(10, 100, 0, false).commission, 10);
  near(buy(100, 500).commission, 180);
});
