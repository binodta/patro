/**
 * Loksewa's exams and questions (.arch/0010), and the checks they pass
 * before they are published. An exam is transcribed from its commission's
 * syllabus; a question belongs to a topic, and an exam's sections list the
 * topics they draw on. The checks prove citations and consistency, not that
 * an answer is right: that is the review's job.
 */
import type { Localized } from "../quiz/quiz.ts";

export interface ExamSection extends Localized {
  unit: string;
  pick: number;
  topics: string[];
  /** Of the constitution, only these Parts (from, to) are in this syllabus. */
  parts?: [number, number][];
}

interface PaperBase extends Localized {
  full: number;
  minutes?: number;
  /** Where in the syllabus each figure is written. */
  cite: { scheme: string; pass?: string; negative?: string; sections?: string; law?: string };
}
export interface Objective extends PaperBase {
  type: "objective";
  pass: number;
  minutes: number;
  questions: number;
  marks: number;
  negative: number;
  sections: ExamSection[];
}
export interface Written extends PaperBase {
  type: "written";
  pass: number;
  minutes: number;
  parts: { questions: number; marks: number }[];
  /** A paper whose questions differ by service: what its syllabus says, in place of parts. */
  varies?: Localized;
}
export interface Other extends PaperBase {
  type: "practical" | "interview";
}
export type Paper = Objective | Written | Other;

export interface Exam {
  slug: string;
  commission: string;
  service: Localized;
  level: Localized;
  post: Localized;
  syllabus: { pscCourse?: number; page?: string; pdf: string; sha256: string; from: Localized; checkedOn: string };
  stages: (Localized & { papers: Paper[] })[];
}

/** The commissions that set these exams: the federal one, then the provinces'. */
export const commissions: Record<string, Localized> = {
  psc: { ne: "लोक सेवा आयोग", en: "Public Service Commission (federal)" },
  koshi: { ne: "प्रदेश लोक सेवा आयोग, कोशी प्रदेश", en: "Koshi Province Public Service Commission" },
  madhesh: { ne: "प्रदेश लोक सेवा आयोग, मधेश प्रदेश", en: "Madhesh Province Public Service Commission" },
  bagmati: { ne: "प्रदेश लोक सेवा आयोग, बागमती प्रदेश", en: "Bagmati Province Public Service Commission" },
  gandaki: { ne: "प्रदेश लोक सेवा आयोग, गण्डकी प्रदेश", en: "Gandaki Province Public Service Commission" },
  lumbini: { ne: "प्रदेश लोक सेवा आयोग, लुम्बिनी प्रदेश", en: "Lumbini Province Public Service Commission" },
  karnali: { ne: "प्रदेश लोक सेवा आयोग, कर्णाली प्रदेश", en: "Karnali Province Public Service Commission" },
  sudurpashchim: { ne: "प्रदेश लोक सेवा आयोग, सुदूरपश्चिम प्रदेश", en: "Sudurpashchim Province Public Service Commission" },
};
/** Level I is the plain four-option question; the others are Level II. */
export const FORMATS = ["choice", "true-false", "matching", "blank", "cause-effect", "odd-one-out"];
/** What an answer rests on: an article's number, a sourced fact, or worked steps. */
export const KINDS = ["article", "fact", "reasoning"];
const LANGS = ["both", "ne", "en"];
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toJSON()?.slice(0, 10) === s;
const isPage = (n: unknown) => Number.isInteger(n) && (n as number) > 0;

type Text = Partial<Localized>;
export interface LoksewaQuestion {
  n: number;
  slug: string;
  topic: string;
  kind: "article" | "fact" | "reasoning";
  lang: "both" | "ne" | "en";
  format: string;
  q: Text;
  options: Text[];
  answer: number;
  why: Text;
  source?: {
    doc: string;
    article?: number;
    clause?: number;
    quote?: string;
    /** The page of the Nepali edition the Nepali was compared with. */
    nePage?: number;
    page?: number;
    /** A web page has no page number: the day (AD) it was read instead. */
    readOn?: string;
    url?: string;
    /** The publication's name, for a source other than the constitution. */
    title?: Localized;
  };
  /** Figures and current affairs: the last day (AD) the answer holds. */
  validUntil?: string;
  retired?: Localized;
}

export function checkExam(exam: Exam, topics: readonly string[]): string[] {
  const out: string[] = [];
  const bad = (what: string) => out.push(`${exam.slug}: ${what}`);
  if (!commissions[exam.commission]) bad(`unknown commission ${exam.commission}`);
  if (!/^https:\/\/([\w-]+\.)*gov\.np\//.test(exam.syllabus.pdf)) bad("the syllabus is not on a gov.np site");
  if (!/^[0-9a-f]{64}$/.test(exam.syllabus.sha256)) bad("the syllabus has no sha256");
  const papers = exam.stages.flatMap((s) => s.papers);
  if (!papers.some((p) => p.type === "objective")) bad("no objective paper");
  for (const p of papers) {
    if (!p.cite?.scheme) bad(`${p.en}: no cite for the scheme`);
    if (p.type === "written" && !(p.varies && !p.parts.length) && p.parts.reduce((t, x) => t + x.questions * x.marks, 0) !== p.full) bad(`${p.en}: the parts do not add up to ${p.full} marks`);
    if (p.type !== "objective") continue;
    for (const k of ["pass", "negative", "sections", "law"] as const) if (!p.cite[k]) bad(`${p.en}: no cite for ${k}`);
    if (p.questions * p.marks !== p.full) bad(`${p.en}: ${p.questions} × ${p.marks} is not ${p.full}`);
    if (!(p.pass > 0 && p.pass < p.full) || !(p.negative >= 0 && p.negative < 1)) bad(`${p.en}: pass or negative marking out of range`);
    const picks = p.sections.reduce((t, s) => t + s.pick, 0);
    if (picks !== p.questions) bad(`${p.en}: the sections pick ${picks}, not ${p.questions}`);
    if (new Set(p.sections.map((s) => s.unit)).size !== p.sections.length) bad(`${p.en}: a unit is listed twice`);
    // A question joins every unit that lists its topic, so a topic in two units would be drawn twice.
    const listed = p.sections.flatMap((s) => s.topics);
    for (const t of new Set(listed)) if (listed.filter((x) => x === t).length > 1) bad(`${p.en}: topic ${t} is in more than one unit`);
    for (const s of p.sections) {
      if (!s.topics.length) bad(`unit ${s.unit} has no topic`);
      for (const t of s.topics) if (!topics.includes(t)) bad(`unit ${s.unit}: unknown topic ${t}`);
    }
  }
  return out;
}

const digits = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
const numbers = (s: string): string[] => digits(s).match(/\d+(?:[.,/-]\d+)*/g) ?? [];
/** A number with at most one word on either side: "धारा १६", "Article 16", "५९ जना". */
const isNumber = (s: string) => numbers(s).length === 1 && s.trim().split(/\s+/).length <= 3;

export function checkQuestions(questions: readonly LoksewaQuestion[], topics: readonly string[]): string[] {
  const out: string[] = [];
  const seenN = new Set<number>();
  const seenSlug = new Set<string>();
  for (const q of questions) {
    const bad = (what: string) => out.push(`question ${q.n}: ${what}`);
    if (seenN.has(q.n)) bad("the number is used twice");
    if (seenSlug.has(q.slug)) bad(`the slug ${q.slug} is used twice`);
    seenN.add(q.n);
    seenSlug.add(q.slug);
    if (!Number.isInteger(q.n) || q.n < 1) bad("the number is not a whole number");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.slug)) bad("the slug is not lower-case words");
    if (!topics.includes(q.topic)) bad(`unknown topic ${q.topic}`);
    if (!FORMATS.includes(q.format)) bad(`unknown format ${q.format}`);
    if (!KINDS.includes(q.kind)) bad(`unknown kind ${q.kind}`);
    if (!LANGS.includes(q.lang)) bad(`unknown lang ${q.lang}`);
    if (q.options.length !== 4) bad("not four options");
    if (!Number.isInteger(q.answer) || !q.options[q.answer]) bad("the answer is not one of the options");
    const langs = q.lang === "both" ? (["ne", "en"] as const) : ([q.lang] as const);
    for (const l of ["ne", "en"] as const) {
      const texts = [q.q[l], q.why[l], ...q.options.map((o) => o[l])];
      if ((langs as readonly string[]).includes(l)) {
        if (texts.some((t) => !t?.trim())) bad(`a text is missing in ${l}`);
        const options = q.options.map((o) => o[l]?.trim());
        if (new Set(options).size !== options.length) bad(`two options are the same in ${l}`);
      } else if (texts.some((t) => t)) bad(`has some ${l} text but lang is ${q.lang}`);
    }
    if (q.lang === "both") {
      q.options.forEach((o, i) => {
        const [ne, en] = [o.ne ?? "", o.en ?? ""];
        if (isNumber(ne) && isNumber(en) && numbers(ne)[0] !== numbers(en)[0]) bad(`option ${i + 1} is ${ne} in Nepali but ${en} in English`);
      });
    }
    if (q.validUntil && !isDay(q.validUntil)) bad("validUntil is not a date");
    if (q.retired && !(q.retired.ne?.trim() && q.retired.en?.trim())) bad("a retired question needs its reason in both languages");

    // Any source is shown on the page, so it is checked whatever the kind.
    const s = q.source;
    if (s?.doc === "constitution") {
      if (!isPage(s.article) || !s.quote) bad("a constitution question needs its article and a quote");
      if (s.clause !== undefined && !isPage(s.clause)) bad("the clause is not a number");
      if (q.lang !== "en" && !isPage(s.nePage)) bad("the Nepali has not been compared with a page (nePage)");
    } else if (s && !(/^https:\/\//.test(s.url ?? "") && (isPage(s.page) || isDay(s.readOn ?? "")) && s.title?.ne && s.title.en)) bad("the source needs a title in both languages, a url and a page (or, for a web page, readOn)");
    if (q.kind === "reasoning") {
      for (const l of langs) if ((q.why[l] ?? "").split(/[।.?!]\s+|\n/).filter((x) => x.trim()).length < 2) bad(`the ${l} solution has fewer than two steps`);
      continue;
    }
    if (!s) {
      bad("no source");
      continue;
    }
    if (q.kind === "article") {
      if (q.format !== "choice") bad("an article question is a plain choice");
      for (const l of langs) {
        q.options.forEach((o, i) => {
          const names = numbers(o[l] ?? "").includes(String(s.article));
          if (names !== (i === q.answer)) bad(`option ${i + 1} (${l}) ${names ? "names" : "does not name"} article ${s.article}`);
        });
      }
    }
  }
  return out;
}

/** A published question keeps its number and its address: it is corrected or retired, never removed. */
export function checkKept(before: readonly LoksewaQuestion[], after: readonly LoksewaQuestion[]): string[] {
  const now = new Map(after.map((q) => [q.n, q.slug]));
  return before.filter((q) => now.get(q.n) !== q.slug).map((q) => `question ${q.n}: ${now.has(q.n) ? `its slug ${q.slug} was changed` : "it was removed; retire it instead"}`);
}
