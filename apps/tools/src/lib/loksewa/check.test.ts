import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { checkExam, checkKept, checkQuestions, type Exam, type LoksewaQuestion, type Objective } from "./check.ts";

const dir = new URL("../../../content/loksewa/", import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, dir), "utf8"));
const topics = Object.keys(read("topics.json"));
const exams: Exam[] = readdirSync(new URL("exams/", dir)).map((f) => read(`exams/${f}`));
const objective = (e: Exam) => e.stages.flatMap((s) => s.papers).find((p): p is Objective => p.type === "objective")!;

test("every exam passes its checks", () => {
  assert.deepEqual(exams.flatMap((e) => checkExam(e, topics)), []);
});

test("the schemes, as the syllabi print them", () => {
  const scheme = (slug: string) => {
    const p = objective(exams.find((e) => e.slug === slug)!);
    return [p.questions, p.marks, p.minutes, p.pass, p.negative, p.sections.length];
  };
  assert.deepEqual(scheme("psc-kharidar"), [50, 2, 45, 45, 0.2, 15]);
  assert.deepEqual(scheme("madhesh-staff-nurse"), [50, 2, 45, 40, 0.2, 12]);
  assert.deepEqual(scheme("koshi-staff-nurse"), [50, 2, 45, 40, 0.2, 16]);
  assert.deepEqual(scheme("psc-nayab-subba"), [50, 2, 45, 45, 0.2, 14]);
  assert.deepEqual(scheme("psc-section-officer"), [100, 1, 90, 45, 0.2, 16]);
  assert.deepEqual(scheme("psc-computer-engineer"), [100, 1, 90, 40, 0.2, 7]);
  assert.deepEqual(scheme("psc-civil-engineer"), [100, 1, 90, 40, 0.2, 14]);
  assert.deepEqual(scheme("psc-electrical-engineer"), [100, 1, 90, 40, 0.2, 14]);
});

test("an exam that breaks a rule is named", () => {
  const broken = (change: (e: Exam, p: Objective) => void) => {
    const e = structuredClone(exams.find((x) => x.slug === "psc-kharidar")!);
    change(e, objective(e));
    return checkExam(e, topics).join("\n");
  };
  assert.match(broken((_, p) => (p.sections[0].pick = 7)), /pick 51, not 50/);
  assert.match(broken((_, p) => (p.marks = 1)), /50 × 1 is not 100/);
  assert.match(broken((_, p) => delete p.cite.negative), /no cite for negative/);
  assert.match(broken((_, p) => (p.sections[0].topics = ["nothing"])), /unknown topic nothing/);
  assert.match(broken((_, p) => (p.sections[1].unit = "1")), /listed twice/);
  assert.match(broken((_, p) => p.sections[1].topics.push("geo/solar")), /topic geo\/solar is in more than one unit/);
  assert.match(broken((e) => (e.commission = "xyz")), /unknown commission/);
  assert.match(broken((e) => (e.syllabus.pdf = "https://example.com/gov.np/a.pdf")), /not on a gov.np site/);
  assert.match(broken((e) => ((e.stages[1].papers[0] as { full: number }).full = 90)), /do not add up to 90/);
});

const good: LoksewaQuestion = {
  n: 1,
  slug: "right-to-live-with-dignity",
  topic: "governance/constitution",
  kind: "article",
  lang: "both",
  format: "choice",
  q: { ne: "सम्मानपूर्वक बाँच्न पाउने हक संविधानको कुन धारामा छ?", en: "Which article gives the right to live with dignity?" },
  options: [16, 17, 18, 22].map((n) => ({ ne: `धारा ${String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[+d])}`, en: `Article ${n}` })),
  answer: 0,
  why: { ne: "धारा १६ को शीर्षक यही हो।", en: "It is the title of Article 16." },
  source: { doc: "constitution", article: 16, clause: 1, quote: "Every person shall have the right to live with dignity.", nePage: 11 },
};

test("a question that breaks a rule is named", () => {
  const broken = (change: (q: LoksewaQuestion) => void) => {
    const q = structuredClone(good);
    change(q);
    return checkQuestions([q], topics).join("\n");
  };
  assert.equal(broken(() => {}), "");
  assert.match(broken((q) => q.options.pop()), /not four options/);
  assert.match(broken((q) => (q.answer = 4)), /not one of the options/);
  assert.match(broken((q) => (q.answer = 1)), /option 1 \(ne\) names article 16/);
  assert.match(broken((q) => (q.options[1].ne = "धारा १९")), /option 2 is धारा १९ in Nepali but Article 17/);
  assert.match(broken((q) => (q.options[2].en = "Article 17")), /two options are the same in en/);
  assert.match(broken((q) => delete q.why.en), /missing in en/);
  assert.match(broken((q) => (q.lang = "ne")), /some en text but lang is ne/);
  assert.match(broken((q) => delete q.source!.quote), /its article and a quote/);
  assert.match(broken((q) => delete q.source!.nePage), /nePage/);
  assert.match(broken((q) => delete q.source), /no source/);
  assert.match(broken((q) => (q.topic = "x")), /unknown topic/);
  assert.match(broken((q) => (q.format = "essay")), /unknown format/);
  assert.match(broken((q) => (q.format = "matching")), /plain choice/);
  assert.match(broken((q) => (q.slug = "Not A Slug")), /slug/);
  assert.match(broken((q) => (q.source = { doc: "economic-survey" })), /a url and a page/);
  // A typo in the kind must not switch off the answer's check.
  assert.match(broken((q) => (q.kind = "artcle" as "article")), /unknown kind artcle/);
  assert.match(broken((q) => (q.lang = "np" as "ne")), /unknown lang np/);
  // A worked answer's source is shown too, so half of one is refused.
  assert.match(broken((q) => { q.kind = "reasoning"; q.source = { doc: "survey", url: "https://x.gov.np/a.pdf", page: 2 }; }), /a title in both languages/);
  // A web page has no page number, but must say when it was read.
  const web = { doc: "un", url: "https://www.un.org/en/about-us", title: { ne: "रा", en: "UN" } };
  assert.match(broken((q) => { q.kind = "fact"; q.source = { ...web }; }), /readOn/);
  assert.doesNotMatch(broken((q) => { q.kind = "fact"; q.source = { ...web, readOn: "2026-12-23" }; }), /readOn/);
  assert.match(broken((q) => (q.validUntil = "2027-13-45")), /not a date/);
  assert.match(broken((q) => (q.validUntil = "2027-02-30")), /not a date/);
  assert.equal(broken((q) => (q.validUntil = "2027-07-16")), "");
  assert.match(broken((q) => (q.retired = { ne: "पुरानो", en: "" })), /in both languages/);
  assert.match(broken((q) => { q.kind = "reasoning"; delete q.source; }), /fewer than two steps/);
  assert.match(checkQuestions([good, good], topics).join("\n"), /number is used twice/);
});

test("fiscal years and dates agree across scripts", () => {
  const q = structuredClone(good);
  q.kind = "fact";
  q.options = ["2080/81", "2081/82", "2082/83", "2083/84"].map((y) => ({ ne: y.replace(/\d/g, (d) => "०१२३४५६७८९"[+d]), en: y }));
  assert.deepEqual(checkQuestions([q], topics), []);
  q.options[0].en = "2023/24";
  assert.match(checkQuestions([q], topics).join("\n"), /2023\/24 in English/);
});

test("a published question is kept, at its address", () => {
  assert.deepEqual(checkKept([good], [{ ...good, answer: 1 }]), []);
  assert.match(checkKept([good], [])[0], /retire it instead/);
  assert.match(checkKept([good], [{ ...good, slug: "other" }])[0], /was changed/);
});
