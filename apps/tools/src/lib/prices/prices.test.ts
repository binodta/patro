import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nepalDate, parseForex, parseFuel, parseGold } from "./prices.ts";

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url), "utf8"));

test("the Nepal date of an instant", () => {
  assert.equal(nepalDate("2026-12-22T04:56:35.297+00:00"), "2026-12-22");
  assert.equal(nepalDate("2026-12-21T18:15:00Z"), "2026-12-22");
  assert.equal(nepalDate("2026-12-21T18:14:59Z"), "2026-12-21");
});

test("gold: fine gold and silver per tola and 10 g; tejabi at Rs 1 is skipped", () => {
  const g = parseGold(fixture("gold"));
  assert.equal(g.date, "2026-12-22");
  assert.deepEqual(g.rates.find((r) => r.metal === "fine" && r.unit === "tola"), { metal: "fine", unit: "tola", today: 245100, yesterday: 248100 });
  assert.equal(g.rates.find((r) => r.metal === "silver" && r.unit === "10g")!.today, 2623.5);
  assert.ok(!g.rates.some((r) => r.metal === "tejabi"));
  assert.throws(() => parseGold([]));
  assert.throws(() => parseGold({ message: "error" }));
});

test("forex: NRB's rates per unit", () => {
  const f = parseForex(fixture("forex"));
  assert.equal(f.date, "2026-12-22");
  assert.equal(f.currencies.length, 22);
  assert.deepEqual(f.currencies.find((c) => c.iso3 === "INR"), { iso3: "INR", name: "Indian Rupee", unit: 100, buy: 160, sell: 160.15 });
  assert.throws(() => parseForex([{ iso3: "USD", unit: 1, buy: "x", sell: "1" }]));
});

test("a blank or zero price is refused, never shown as Rs 0", () => {
  for (const blank of [null, "", " ", 0, "0", false, []]) {
    for (const field of ["buy", "sell", "unit"]) {
      const rows = fixture("forex");
      rows[1][field] = blank;
      assert.throws(() => parseForex(rows), `${field}: ${JSON.stringify(blank)}`);
    }
    const gold = fixture("gold");
    gold.find((r: { rateType: string }) => r.rateType.includes("छापावाल")).todayBaseRatePerGram = blank;
    assert.throws(() => parseGold(gold), `gold: ${JSON.stringify(blank)}`);
    const fuel = fixture("fuel");
    for (const row of fuel.data) row.price = blank;
    assert.throws(() => parseFuel(fuel), `fuel: ${JSON.stringify(blank)}`);
  }
  const undated = fixture("forex");
  delete undated[0].date;
  assert.throws(() => parseForex(undated));
});

test("fuel: the latest price of each fuel in each depot group", () => {
  const groups = parseFuel(fixture("fuel"));
  assert.deepEqual(groups.map((g) => g.ne), ["पहिलो वर्ग", "दोस्रो वर्ग", "तेस्रो वर्ग"]);
  const first = groups[0];
  assert.ok(first.places.some((p) => p.en === "Kathmandu"));
  assert.deepEqual(first.prices, { petrol: 200, diesel: 200, kerosene: 200, "lp-gas": 2060 });
  assert.equal(groups[1].prices.petrol, 197.5);
  assert.equal(groups[2].prices.diesel, 199);
  assert.equal(first.date, "2026-12-15");
  assert.throws(() => parseFuel({ data: [] }));
});
