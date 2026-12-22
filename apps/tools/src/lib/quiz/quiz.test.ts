import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { daily, drill, paper, quota, random, review, score, seedOf, shuffle, type Bank } from "./quiz.ts";

const load = (id: string) =>
  JSON.parse(readFileSync(new URL(`../../../public/license/${id}.json`, import.meta.url), "utf8")) as Bank;
const ak = load("ak");
const b = load("b");

test("DoTM's banks: 500 questions each, in the stated pools", () => {
  for (const bank of [ak, b]) {
    assert.equal(bank.questions.length, 500);
    assert.deepEqual(
      bank.sections.map((s) => s.pool),
      bank.sections.map((_, i) => bank.questions.filter((q) => q.section === i).length),
    );
    for (const q of bank.questions) {
      assert.equal(q.options.length, 4, q.id);
      assert.ok(q.answer >= 0 && q.answer < 4, q.id);
    }
    assert.equal(new Set(bank.questions.map((q) => q.id)).size, 500);
  }
});

test("questions the two editions answer differently carry the reason", () => {
  const q = ak.questions.find((x) => x.n === 215)!;
  assert.equal(q.options[q.answer], "60 marks");
  assert.match(q.why!.en, /pass mark at 60/);
  assert.equal(ak.questions.filter((x) => x.why).length, 7);
  assert.equal(b.questions.filter((x) => x.why).length, 2);
});

test("the same seed, the same numbers", () => {
  const r1 = random(42);
  const r2 = random(42);
  assert.deepEqual([r1(), r1(), r1()], [r2(), r2(), r2()]);
  assert.notEqual(seedOf("ak:2083-09-07"), seedOf("ak:2083-09-08"));
  assert.deepEqual(shuffle([1, 2, 3, 4, 5], random(1)).sort(), [1, 2, 3, 4, 5]);
});

test("a full paper is DoTM's: 25 questions, 6 5 3 2 3 6 by section", () => {
  const p = paper(ak, 7);
  assert.equal(p.length, 25);
  assert.deepEqual(
    ak.sections.map((_, i) => p.filter((q) => q.section === i).length),
    [6, 5, 3, 2, 3, 6],
  );
  assert.equal(new Set(p.map((q) => q.id)).size, 25);
  assert.deepEqual(paper(ak, 7), p);
  assert.notDeepEqual(paper(ak, 8), p);
});

test("a smaller or larger paper keeps each section's share", () => {
  assert.deepEqual(quota(ak.sections, 25), [6, 5, 3, 2, 3, 6]);
  assert.deepEqual(quota(ak.sections, 10), [3, 2, 1, 1, 1, 2]);
  assert.equal(quota(ak.sections, 100).reduce((s, c) => s + c, 0), 100);
  assert.deepEqual(quota(ak.sections, 1000), [130, 90, 80, 30, 60, 110]);
});

test("the day's set is the same all day, and another the next", () => {
  assert.deepEqual(daily(ak, "2083-09-07"), daily(ak, "2083-09-07"));
  assert.notDeepEqual(daily(ak, "2083-09-07"), daily(ak, "2083-09-08"));
  assert.notDeepEqual(daily(ak, "2083-09-07"), daily(b, "2083-09-07"));
  assert.equal(daily(ak, "2083-09-07").length, 10);
});

test("a drill: one section, or the questions to look at again", () => {
  assert.equal(drill(ak, 1, { section: 5 }).length, 110);
  assert.deepEqual(drill(ak, 1, { ids: ["ak-3", "ak-1"] }).map((q) => q.id).sort(), ["ak-1", "ak-3"]);
});

test("a score: 4 marks each, 60 of 100 passes", () => {
  const p = paper(ak, 3);
  const right = p.map((q) => q.answer);
  const wrong = (q: (typeof p)[number]) => (q.answer + 1) % 4;
  assert.deepEqual([score(ak, p, right).marks, score(ak, p, right).max, score(ak, p, right).passed], [100, 100, true]);
  const fifteen = p.map((q, i) => (i < 15 ? q.answer : wrong(q)));
  assert.deepEqual([score(ak, p, fifteen).marks, score(ak, p, fifteen).passed], [60, true]);
  const fourteen = p.map((q, i) => (i < 14 ? q.answer : null));
  assert.deepEqual([score(ak, p, fourteen).marks, score(ak, p, fourteen).passed], [56, false]);
  const s = score(ak, p, fifteen);
  assert.equal(s.bySection.reduce((t, x) => t + x.correct, 0), 15);
  assert.equal(s.bySection.reduce((t, x) => t + x.total, 0), 25);
});

test("a paper of 10 passes at 6", () => {
  const p = daily(ak, "2083-09-07");
  assert.equal(score(ak, p, p.map((q, i) => (i < 6 ? q.answer : null))).passed, true);
  assert.equal(score(ak, p, p.map((q, i) => (i < 5 ? q.answer : null))).passed, false);
});

test("the review list: wrong answers go on, right ones come off", () => {
  const p = paper(ak, 5).slice(0, 3);
  const [x, y, z] = p;
  let list = review([], p, [(x.answer + 1) % 4, y.answer, null]);
  assert.deepEqual(list, [x.id]);
  list = review(list, p, [x.answer, (y.answer + 1) % 4, (z.answer + 1) % 4]);
  assert.deepEqual(list, [y.id, z.id]);
  list = review(list, [z], [null]);
  assert.deepEqual(list, [y.id, z.id]);
});
