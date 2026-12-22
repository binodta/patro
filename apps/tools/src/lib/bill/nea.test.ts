import assert from "node:assert/strict";
import { test } from "node:test";
import { neaBill } from "./nea.ts";

test("a 5 A meter: free energy up to 20 units, Rs 3 for them above", () => {
  assert.deepEqual([neaBill(20, 5).energy, neaBill(20, 5).total], [0, 30]);
  // 25 units: 20 x 3 + 5 x 6.50 = 92.50, minimum 50.
  assert.equal(neaBill(25, 5).energy, 92.5);
  assert.equal(neaBill(25, 5).total, 142.5);
});

test("a 15 A meter, 150 units: each band at its own rate", () => {
  // 20 x 4 + 10 x 6.5 + 20 x 8 + 50 x 9.5 + 50 x 9.5 = 80 + 65 + 160 + 475 + 475.
  const b = neaBill(150, 15);
  assert.equal(b.energy, 1255);
  assert.equal(b.minimum, 125);
  assert.equal(b.total, 1380);
  assert.equal(b.rows.length, 5);
});

test("over 250 units, and no units", () => {
  const b = neaBill(300, 30); // 100 + 65 + 160 + 475 + 1425 + 550
  assert.equal(b.energy, 2775);
  assert.equal(b.minimum, 200);
  assert.deepEqual(neaBill(0, 15), { minimum: 50, rows: [], energy: 0, total: 50 });
});

test("a band row ends at the units used", () => {
  assert.deepEqual(neaBill(25, 5).rows.map((r) => [r.from, r.to]), [[1, 20], [21, 25]]);
  assert.equal(neaBill(300, 15).rows.at(-1)!.to, 300);
});
