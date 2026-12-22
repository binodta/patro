import assert from "node:assert/strict";
import { test } from "node:test";
import { bestQuality, coverCrop } from "./photo.ts";

test("the crop keeps the target's shape, centred", () => {
  assert.deepEqual(coverCrop(4000, 3000, 350, 350), [500, 0, 3000, 3000]);
  assert.deepEqual(coverCrop(3000, 4000, 300, 120), [0, 1400, 3000, 1200]);
  assert.deepEqual(coverCrop(413, 531, 413, 531), [0, 0, 413, 531]);
});

test("the best quality under the limit", async () => {
  // A file of 1,000 KB at quality 1, shrinking in proportion.
  const encode = async (q: number) => q * 1_000_000;
  const q = await bestQuality(encode, 500_000);
  assert.ok(q !== null && q <= 0.5 && q > 0.48, String(q));
  assert.equal(await bestQuality(encode, 2_000_000), 0.95);
  assert.equal(await bestQuality(encode, 100_000), null);
});

test("1080p keeps the shape: the shorter side 1080, the longer at most 1920", async () => {
  const { fitSize } = await import("./photo.ts");
  assert.deepEqual(fitSize(2480, 3508, 1080, 1920), [1080, 1528]); // an A4 scan at 300 dpi
  assert.deepEqual(fitSize(4000, 3000, 1080, 1920), [1440, 1080]);
  assert.deepEqual(fitSize(4000, 1000, 1080, 1920), [1920, 480]); // a long strip: the cap wins
  assert.deepEqual(fitSize(800, 600, 1080, 1920), [800, 600]); // never larger
  assert.deepEqual(fitSize(800, 600, Infinity, Infinity), [800, 600]);
});
