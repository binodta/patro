import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bankOf, cite, live, mockReady, partOf } from "./banks.ts";
import type { Exam, LoksewaQuestion } from "./check.ts";

const exam = (slug: string) => JSON.parse(readFileSync(new URL(`../../../content/loksewa/exams/${slug}.json`, import.meta.url), "utf8")) as Exam;
const text = (s: string) => ({ ne: `${s} ने`, en: s });
const make = (n: number, topic: string, article?: number, more: Partial<LoksewaQuestion> = {}): LoksewaQuestion => ({
  n, slug: `q-${n}`, topic, kind: "fact", lang: "both", format: "choice", q: text(`q${n}`), options: ["a", "b", "c", "d"].map(text), answer: 1, why: text("why"),
  source: article ? { doc: "constitution", article, clause: 2, quote: "x", nePage: 1 } : undefined, ...more,
});

test("articles fall in the constitution's Parts", () => {
  assert.deepEqual([1, 9, 10, 16, 48, 49, 242, 308].map(partOf), [1, 1, 2, 3, 3, 4, 23, 35]);
});

test("one question serves every exam whose syllabus covers it", () => {
  const qs = [make(1, "governance/constitution", 16), make(2, "governance/constitution", 74), make(3, "geo/nepal"), make(4, "nursing/midwifery")];
  const ids = (slug: string) => bankOf(exam(slug), qs, "en").questions.map((q) => q.id);
  assert.deepEqual(ids("psc-kharidar"), ["3", "1", "2"]);
  // Koshi's syllabus takes Parts 1-5 and 13-22: Article 74 (Part 7) is not in it.
  assert.deepEqual(ids("koshi-staff-nurse"), ["4", "1"]);
  assert.deepEqual(ids("madhesh-staff-nurse"), ["1", "2", "3", "4"]);
});

test("the bank carries the paper's rules, and each question its source", () => {
  const bank = bankOf(exam("psc-kharidar"), [make(1, "governance/constitution", 16)], "ne");
  assert.deepEqual(bank.exam, { minutes: 45, marks: 2, pass: 45, negative: 0.2 });
  assert.equal(bank.questions[0].source!.text, "नेपालको संविधान, धारा १६(२)");
  const web = make(2, "geo/nepal", undefined, { source: { doc: "un", url: "https://www.un.org/", readOn: "2026-12-23", title: text("UN") } });
  assert.deepEqual(cite(web, "en"), { text: "UN", url: "https://www.un.org/" });
  assert.equal(bank.questions[0].page, "/loksewa/q/1-q-1");
  assert.equal(cite(make(1, "geo/nepal"), "en"), undefined);
});

test("a question in one language is shown in it, and says so", () => {
  const only = make(1, "geo/nepal", undefined, { lang: "ne", q: { ne: "प्रश्न" }, options: ["क", "ख", "ग", "घ"].map((ne) => ({ ne })), why: { ne: "किन" } });
  const q = bankOf(exam("psc-kharidar"), [only], "en").questions[0];
  assert.deepEqual([q.q, q.lang, q.page], ["प्रश्न", "ne", "/loksewa/q/1-q-1"]);
});

test("retired and expired questions are not asked", () => {
  const qs = [make(1, "geo/nepal"), make(2, "geo/nepal", undefined, { retired: text("wrong") }), make(3, "geo/nepal", undefined, { validUntil: "2027-01-10" })];
  assert.deepEqual(live(qs, "2027-01-10").map((q) => q.n), [1, 3]);
  assert.deepEqual(live(qs, "2027-01-11").map((q) => q.n), [1]);
});

test("the mock opens when every section holds three times its share", () => {
  const e = exam("psc-kharidar");
  const paper = e.stages[0].papers[0];
  assert.ok(paper.type === "objective");
  let n = 0;
  const full = paper.sections.flatMap((s) => [...Array(s.pick * 3)].map(() => make(++n, s.topics[0])));
  assert.equal(mockReady(bankOf(e, full, "ne")), true);
  assert.equal(mockReady(bankOf(e, full.slice(1), "ne")), false);
});
