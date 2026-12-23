/** An exam and the questions its sections draw on, as a bank of the quiz engine (.arch/0010). */
import type { Bank, Question } from "../quiz/quiz.ts";
import { digits } from "../format.ts";
import { href, type Locale } from "../site.ts";
import { commissions, type Exam, type ExamSection, type LoksewaQuestion, type Objective } from "./check.ts";

/** The first article of each of the constitution's 35 Parts. */
const PARTS = [1, 10, 16, 49, 56, 61, 74, 83, 109, 115, 126, 157, 162, 175, 197, 203, 214, 221, 228, 231, 238, 240, 242, 245, 248, 250, 252, 266, 269, 273, 274, 275, 295, 306, 307];
export const partOf = (article: number) => PARTS.filter((first) => first <= article).length;

export const objective = (exam: Exam) => exam.stages.flatMap((s) => s.papers).find((p): p is Objective => p.type === "objective")!;

/** The questions a reader is asked: not retired, and true on this day ("YYYY-MM-DD"). */
export const live = (questions: readonly LoksewaQuestion[], day: string) =>
  questions.filter((q) => !q.retired && !(q.validUntil && q.validUntil < day));

const covers = (s: ExamSection, q: LoksewaQuestion) =>
  s.topics.includes(q.topic) &&
  (!s.parts || q.source?.doc !== "constitution" || s.parts.some(([from, to]) => partOf(q.source!.article!) >= from && partOf(q.source!.article!) <= to));

/** The language a question is shown in on a page: the page's, if it is written in it. */
export const langOf = (q: LoksewaQuestion, lang: Locale): Locale => (q.lang === "both" ? lang : q.lang);
export const pathOf = (q: LoksewaQuestion) => `/q/${q.n}-${q.slug}`;

export const CONSTITUTION = "https://giwmscdnone.gov.np/media/files/Constitution%20of%20Nepal%20(2nd%20amd.%20English)_xf33zb3.pdf";

/** Where a question's answer is written: "Constitution of Nepal, Article 16(1)". */
export function cite(q: LoksewaQuestion, lang: Locale): { text: string; url: string } | undefined {
  const s = q.source;
  if (!s) return undefined;
  const d = (x: number) => digits(String(x), lang);
  if (s.doc === "constitution") {
    const clause = s.clause ? `(${d(s.clause)})` : "";
    return { text: lang === "en" ? `Constitution of Nepal, Article ${s.article}${clause}` : `नेपालको संविधान, धारा ${d(s.article!)}${clause}`, url: CONSTITUTION };
  }
  if (!s.page) return { text: s.title![lang], url: s.url! };
  return { text: lang === "en" ? `${s.title!.en}, page ${s.page}` : `${s.title!.ne}, पृष्ठ ${d(s.page!)}`, url: s.url! };
}

export function bankOf(exam: Exam, questions: readonly LoksewaQuestion[], lang: Locale): Bank {
  const paper = objective(exam);
  const out: Question[] = [];
  paper.sections.forEach((s, section) => {
    for (const q of questions) {
      if (!covers(s, q)) continue;
      const l = langOf(q, lang);
      const why = q.why[l]!;
      out.push({
        id: String(q.n),
        n: q.n,
        section,
        q: q.q[l]!,
        options: q.options.map((o) => o[l]!),
        answer: q.answer,
        why: { ne: why, en: why },
        source: cite(q, lang),
        page: href("loksewa", l, pathOf(q)),
        ...(l === lang ? {} : { lang: l }),
      });
    }
  });
  return {
    id: exam.slug,
    title: exam.post,
    source: { publisher: commissions[exam.commission].en, year: exam.syllabus.from.en, page: exam.syllabus.page ?? exam.syllabus.pdf, pdf: exam.syllabus.pdf },
    exam: { minutes: paper.minutes, marks: paper.marks, pass: paper.pass, negative: paper.negative },
    sections: paper.sections.map((s, i) => ({ ne: s.ne, en: s.en, pick: s.pick, pool: out.filter((q) => q.section === i).length })),
    questions: out,
  };
}

/** The mock is the exam's own paper, so it opens once no section is thin: two mocks then share a third at most, on average. */
export const mockReady = (bank: Bank) => bank.sections.every((s) => s.pool >= 3 * s.pick);
