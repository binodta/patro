import assert from "node:assert/strict";
import { test } from "node:test";
import { box, inkOnly, placementFrom, winAnsi } from "./form.ts";

test("winAnsi: Latin text yes, Devanagari and ticks no", () => {
  assert.equal(winAnsi("Ram Bahadur, 12/05 – Café “ok”"), true);
  assert.equal(winAnsi("राम बहादुर"), false);
  assert.equal(winAnsi("✓"), false);
  assert.equal(winAnsi("२०८३"), false);
});

test("placement: upright, and on a page turned 90°", () => {
  assert.deepEqual(placementFrom([100, 200], [160, 200]), { x: 100, y: 200, angle: 0 });
  assert.deepEqual(placementFrom([300, 100], [300, 160]), { x: 300, y: 100, angle: 90 });
  assert.deepEqual(placementFrom([300, 100], [240, 100]), { x: 300, y: 100, angle: 180 });
});

test("box: either corner order", () => {
  assert.deepEqual(box([50, 700, 250, 680]), [50, 680, 200, 20]);
  assert.deepEqual(box([250, 680, 50, 700]), [50, 680, 200, 20]);
});

test("inkOnly: paper clears, ink stays", () => {
  const px = new Uint8ClampedArray([255, 255, 255, 255, 235, 230, 220, 255, 20, 20, 60, 255, 170, 170, 170, 255]);
  inkOnly(px);
  assert.deepEqual([px[3], px[7], px[11]], [0, 0, 255]);
  assert.ok(px[15] > 0 && px[15] < 255);
});
