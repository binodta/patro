import assert from "node:assert/strict";
import { test } from "node:test";
import { bandOf, cgpa, gpa, gradeOf } from "./gpa.ts";

test("each band's edges", () => {
  assert.deepEqual(gradeOf(90), { grade: "A+", point: 4 });
  assert.deepEqual(gradeOf(89.9), { grade: "A", point: 3.6 });
  assert.deepEqual(gradeOf(35), { grade: "D", point: 1.6 });
  assert.deepEqual(gradeOf(34.9), { grade: "NG", point: null });
});

test("a GPA is weighted by credit hours", () => {
  // A+ (4.0) over 4 hours and B (2.8) over 1 hour: (16 + 2.8) / 5 = 3.76.
  assert.equal(gpa([{ percent: 95, credit: 4 }, { percent: 65, credit: 1 }]), 3.76);
  assert.equal(gpa([{ percent: 95, credit: 4 }, { percent: 20, credit: 4 }]), null);
});

test("a GPA's grade and band of marks", () => {
  assert.deepEqual(bandOf(3.76), { grade: "A", from: 80, to: 90 });
  assert.deepEqual(bandOf(4), { grade: "A+", from: 90, to: 100 });
  assert.equal(bandOf(1.2), null);
});

test("a CGPA weights each term by its credits", () => {
  // (3.5 x 15 + 3.0 x 18 + 3.8 x 12) / 45 = 152.1 / 45 = 3.38
  assert.equal(cgpa([{ gpa: 3.5, credit: 15 }, { gpa: 3.0, credit: 18 }, { gpa: 3.8, credit: 12 }]), 3.38);
  assert.equal(cgpa([]), null);
});
