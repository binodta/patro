import assert from "node:assert/strict";
import { test } from "node:test";
import { findTypedBS, monthFromWord, parseTypedBS } from "./bsinput.ts";

const names = [
  ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कार्तिक", "मंसिर", "पुष", "माघ", "फागुन", "चैत"],
  ["Baishakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"],
];
const d = (year: number, month: number, day: number) => ({ year, month, day });

test("numbers, in either script and any separator", () => {
  assert.deepEqual(parseTypedBS("2083/09/15", names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("2083-9-5", names), d(2083, 9, 5));
  assert.deepEqual(parseTypedBS("२०८३।०९।१५".replace(/।/g, "/"), names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("२०८३ ९ १५", names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("15/09/2083", names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("2083.10.01", names), d(2083, 10, 1));
});

test("month names, Nepali, English and common spellings", () => {
  assert.deepEqual(parseTypedBS("15 Poush 2083", names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("Push 15, 2083", names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("2083 पुस १५ गते", names), d(2083, 9, 15));
  assert.deepEqual(parseTypedBS("वि.सं. २०८३ साल माघ १ गते", names), d(2083, 10, 1));
  assert.deepEqual(parseTypedBS("Saun 3rd 2083", names), d(2083, 4, 3));
  assert.equal(monthFromWord("chai"), 12);
  assert.equal(monthFromWord("ma"), 0); // magh or mangsir: too short to tell
});

test("no year: the given one", () => {
  assert.deepEqual(parseTypedBS("Magh 5", names, 2083), d(2083, 10, 5));
  assert.deepEqual(parseTypedBS("10/5", names, 2083), d(2083, 10, 5));
  assert.equal(parseTypedBS("Magh 5", names), null);
});

test("what it cannot read", () => {
  for (const s of ["", "tomorrow", "2083", "2083/13/01", "2083/09/40", "Magh Poush 5 2083", "5 6 7", "12345/1/1"]) assert.equal(parseTypedBS(s, names, 2083), null, s);
});

test("a date inside a spoken sentence", () => {
  assert.deepEqual(findTypedBS("पुष १५ गते कार्यालयको बैठक", names, 2083), { date: d(2083, 9, 15), rest: "कार्यालयको बैठक" });
  assert.deepEqual(findTypedBS("Board meeting on Magh 5 2083", names), { date: d(2083, 10, 5), rest: "Board meeting" });
  assert.deepEqual(findTypedBS("leave from 3 Falgun", names, 2083), { date: d(2083, 11, 3), rest: "leave from" });
  assert.equal(findTypedBS("call the bank tomorrow", names, 2083), null);
});
