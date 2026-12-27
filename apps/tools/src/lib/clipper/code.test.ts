import assert from "node:assert/strict";
import { test } from "node:test";
import { ALPHABET, brokerId, codeOf, newCode, proof, readCode, safeType, showCode, size } from "./code.ts";

test("new codes are six letters from the alphabet", () => {
  for (let i = 0; i < 200; i++) {
    const code = newCode();
    assert.equal(code.length, 6);
    assert.ok([...code].every((c) => ALPHABET.includes(c)), code);
  }
});

test("codes are read from what people type or paste", () => {
  assert.equal(readCode("k7p 2qm"), "K7P2QM");
  assert.equal(readCode("K7P-2QM"), "K7P2QM");
  assert.equal(readCode("https://400bc.com/clipper#K7P2QM"), "K7P2QM");
  assert.equal(readCode("https://400bc.com/clipper/en#k7p2qm"), "K7P2QM");
  assert.equal(readCode("K7P2Q"), null);
  assert.equal(readCode("K7P2QO"), null); // O is not in the alphabet
  assert.equal(readCode(""), null);
});

test("shown, and named on the pairing service", () => {
  assert.equal(showCode("K7P2QM"), "K7P 2QM");
  assert.equal(brokerId("K7P2QM"), "400bc-clip-K7P2QM");
  assert.equal(codeOf("400bc-clip-K7P2QM"), "K7P2QM");
  assert.equal(codeOf("someone-else"), null);
});

test("both sides make the same proof only with the same PIN", async () => {
  assert.equal(await proof("1234", "AAAAAA", "BBBBBB"), await proof(" 1234 ", "BBBBBB", "AAAAAA"));
  assert.notEqual(await proof("1234", "AAAAAA", "BBBBBB"), await proof("1235", "AAAAAA", "BBBBBB"));
  assert.equal(await proof("", "AAAAAA", "BBBBBB"), await proof("", "BBBBBB", "AAAAAA"));
  assert.notEqual(await proof("", "AAAAAA", "BBBBBB"), await proof("1234", "AAAAAA", "BBBBBB"));
});

test("sizes and safe types", () => {
  assert.equal(size(512), "512 B");
  assert.equal(size(1536), "1.5 KB");
  assert.equal(size(5 * 1024 * 1024), "5.0 MB");
  assert.equal(safeType("image/jpeg"), "image/jpeg");
  assert.equal(safeType("image/svg+xml"), "application/octet-stream");
  assert.equal(safeType("text/html"), "application/octet-stream");
});
