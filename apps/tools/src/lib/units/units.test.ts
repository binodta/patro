import assert from "node:assert/strict";
import { test } from "node:test";
import { convertMeasure, convertWeight } from "./units.ts";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("weights, from the Act's schedule", () => {
  close(convertWeight(1, "tola", "g"), 11.6638);
  close(convertWeight(100, "lal", "tola"), 1);
  close(convertWeight(1, "dharni", "kg"), 2.3934096);
  close(convertWeight(1, "dharni", "pau"), 12); // 2.3934096 / 0.1994508
  // The Act rounds each weight, so these are 80 and 40 to within its rounding.
  close(convertWeight(1, "ser", "tola"), 80, 1e-3); // 933.10 / 11.6638 = 79.9997
  close(convertWeight(1, "man", "ser"), 40, 1e-3); // 37324.2 / 933.10 = 40.0002
  close(convertWeight(1, "kg", "tola"), 85.7354, 1e-4);
});

test("measures: mana, pathi, muri", () => {
  close(convertMeasure(1, "pathi", "mana"), 8);
  close(convertMeasure(1, "muri", "pathi"), 20);
  close(convertMeasure(1, "mana", "l"), 0.568245);
  close(convertMeasure(1, "muri", "l"), 90.9192);
});
