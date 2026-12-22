import assert from "node:assert/strict";
import { test } from "node:test";
import { romanToUnicode as r } from "./roman.ts";

test("words", () => {
  assert.equal(r("mero naam"), "मेरो नाम");
  assert.equal(r("nepaal"), "नेपाल");
  assert.equal(r("garnu"), "गर्नु");
  assert.equal(r("shree"), "श्री");
  assert.equal(r("gyaan"), "ज्ञान");
  assert.equal(r("chhoraa"), "छोरा");
  assert.equal(r("kathmaaDauM"), "कथ्माडौं");
  assert.equal(r("aamaa"), "आमा");
});

test("vowels at the start of a word and after another vowel", () => {
  assert.equal(r("ishwar"), "इश्वर");
  assert.equal(r("Ishwar"), "ईश्वर");
  assert.equal(r("naau"), "नाउ");
});

test("punctuation, digits, nasals", () => {
  assert.equal(r("2083 saal."), "२०८३ साल।");
  assert.equal(r("haa~"), "हाँ");
  assert.equal(r("dhanyabaad!"), "धन्यबाद!");
});
