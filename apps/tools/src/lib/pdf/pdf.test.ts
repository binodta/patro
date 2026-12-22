import assert from "node:assert/strict";
import { test } from "node:test";
import { A4, buildPdf, pdfOverhead, placement } from "./pdf.ts";
import { buildZip, crc32, dosTime } from "./zip.ts";

const fakeJpeg = (size: number) => new Uint8Array(size).fill(0xab);

test("every xref offset points at its object", () => {
  const pdf = buildPdf([{ jpeg: fakeJpeg(1000), width: 1080, height: 1528 }, { jpeg: fakeJpeg(500), width: 1440, height: 1080, gray: true }]);
  const text = new TextDecoder("latin1").decode(pdf);
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  const start = Number(text.match(/startxref\n(\d+)/)![1]);
  assert.ok(text.startsWith("xref\n0 9\n", start));
  const offsets = [...text.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  assert.equal(offsets.length, 8);
  offsets.forEach((o, i) => assert.ok(text.startsWith(`${i + 1} 0 obj`, o), `object ${i + 1}`));
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/DeviceGray/);
  // The PDF is its JPEGs plus no more than the planned overhead.
  assert.ok(pdf.length - 1500 <= pdfOverhead(2), String(pdf.length - 1500));
});

test("A4 placement: fitted, centred, landscape for a wide image", () => {
  const tall = placement(1080, 1528, "a4");
  assert.deepEqual(tall.page, A4);
  assert.ok(Math.abs(tall.box[0] - (A4[0] - tall.box[2]) / 2) < 1e-9);
  assert.ok(tall.box[3] <= A4[1] - 36 + 1e-9);
  assert.deepEqual(placement(1920, 1080, "a4").page, [A4[1], A4[0]]);
  assert.deepEqual(placement(960, 1280, "image").page, [720, 960]);
});

test("zip: the standard CRC, and records in place", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const zip = buildZip([{ name: "a.jpg", data: fakeJpeg(10) }, { name: "फोटो.jpg", data: fakeJpeg(3) }]);
  const view = new DataView(zip.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(zip.length - 22 + 10, true), 2);
  assert.deepEqual(dosTime(new Date(2026, 11, 22, 15, 30, 10)), [(15 << 11) | (30 << 5) | 5, (46 << 9) | (12 << 5) | 22]);
});
