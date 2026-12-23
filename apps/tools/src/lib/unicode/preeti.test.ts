import assert from "node:assert/strict";
import { test } from "node:test";
import { preetiToUnicode as p } from "./preeti.ts";

test("letters and vowel signs", () => {
  assert.equal(p("g]kfn"), "नेपाल");
  assert.equal(p('sf7df08"'), "काठमाण्डू");
  assert.equal(p("cfdf"), "आमा");
  assert.equal(p("/fd|f]"), "राम्रो");
  assert.equal(p("cfFvf"), "आँखा");
});

test("ि typed before its consonant cluster", () => {
  assert.equal(p("lxdfn"), "हिमाल");
  assert.equal(p("dlxnf"), "महिला");
  assert.equal(p("k|lt"), "प्रति");
  assert.equal(p("lk|o"), "प्रिय");
  assert.equal(p("lzIff"), "शिक्षा");
});

test("reph typed after its syllable", () => {
  assert.equal(p("sd{"), "कर्म");
  assert.equal(p("sfo{"), "कार्य");
  assert.equal(p("jt{dfg"), "वर्तमान");
  assert.equal(p("O{Zj/"), "ईश्वर");
});

test("the hook: फ, झ, ऊ, क्र", () => {
  assert.equal(p("kmn"), "फल");
  assert.equal(p("pmhf{"), "ऊर्जा");
  assert.equal(p("emf/"), "झार");
  assert.equal(p("qmd"), "क्रम");
});

test("digits and punctuation", () => {
  assert.equal(p("@)*@."), "२०८२।");
  assert.equal(p("k'?if"), "पुरुष");
  assert.equal(p("g]kfn, ef/t"), "नेपाल, भारत");
});

test("common words of notices and forms", () => {
  const cases: [string, string][] = [
    ["g]kfn ;/sf/", "नेपाल सरकार"], ["k|wfgdGqL", "प्रधानमन्त्री"], ["dGqfno", "मन्त्रालय"], ["ljBfno", "विद्यालय"],
    ["k|b]z", "प्रदेश"], [";+3Lo nf]stGq", "संघीय लोकतन्त्र"], ["/fli6«o", "राष्ट्रिय"], ["Pp6f", "एउटा"],
    ["O{Zj/", "ईश्वर"], ["s[lif", "कृषि"], ["ljsf;", "विकास"], ["!@#$%", "१२३४५"],
  ];
  for (const [preeti, unicode] of cases) assert.equal(p(preeti), unicode, preeti);
});

test("the ¥ key is the r before y that is not a reph", () => {
  assert.equal(p("k'¥ofpg]"), "पुर्\u200dयाउने");
  assert.equal(p("u¥of]"), "गर्\u200dयो");
});
