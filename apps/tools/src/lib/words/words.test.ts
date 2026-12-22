import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX, chequeWords, inWords } from "./words.ts";

test("Nepali words, lakh and crore", () => {
  assert.equal(inWords(0, "ne"), "शून्य");
  assert.equal(inWords(19, "ne"), "उन्नाइस");
  assert.equal(inWords(99, "ne"), "उनान्सय");
  assert.equal(inWords(100, "ne"), "एक सय");
  assert.equal(inWords(125350, "ne"), "एक लाख पच्चीस हजार तीन सय पचास");
  assert.equal(inWords(25000000, "ne"), "दुई करोड पचास लाख");
  assert.equal(inWords(1000000000, "ne"), "एक अर्ब");
});

test("English words, lakh and crore", () => {
  assert.equal(inWords(21, "en"), "twenty-one");
  assert.equal(inWords(1005, "en"), "one thousand five");
  assert.equal(inWords(125350, "en"), "one lakh twenty-five thousand three hundred fifty");
  assert.equal(inWords(MAX, "en"), "ninety-nine kharab ninety-nine arab ninety-nine crore ninety-nine lakh ninety-nine thousand nine hundred ninety-nine");
  assert.throws(() => inWords(MAX + 1, "en"));
  assert.throws(() => inWords(1.5, "en"));
});

test("cheque wording, with and without paisa", () => {
  assert.equal(chequeWords(5000, "en"), "Rupees five thousand only");
  assert.equal(chequeWords(125350.5, "en"), "Rupees one lakh twenty-five thousand three hundred fifty and fifty paisa only");
  assert.equal(chequeWords(1500.25, "ne"), "रुपैयाँ एक हजार पाँच सय र पच्चीस पैसा मात्र");
  // 0.1 + 0.2 style float error does not leak into the paisa.
  assert.equal(chequeWords(0.29, "en"), "Rupees zero and twenty-nine paisa only");
});
