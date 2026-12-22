/**
 * Multiple-choice practice over a question bank (.arch/0008): the papers,
 * the scoring and the review list that /license uses, and that any other
 * bank in this shape (a Loksewa subject) can use too.
 *
 * A bank's questions are published data, shown as given: options keep their
 * order, because "All of the above" and "Both (A) and (B)" depend on it.
 * Only the choice and order of questions is random, and that is seeded, so
 * the same seed always gives the same paper (the day's set is the same for
 * everyone).
 */

export interface Localized {
  en: string;
  ne: string;
}

export interface Section extends Localized {
  /** Questions in the bank. */
  pool: number;
  /** Questions in a full exam paper. */
  pick: number;
}

export interface Question {
  id: string;
  /** Its number in the source. */
  n: number;
  /** Index into the bank's sections. */
  section: number;
  q: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  /** A picture's file name, beside the bank. */
  image?: string;
  /** Why this answer, where the source alone does not settle it. */
  why?: Localized;
}

export interface Bank {
  id: string;
  title: Localized;
  source: { publisher: string; year: string; page: string; pdf: string };
  exam: { minutes: number; marks: number; pass: number };
  sections: Section[];
  questions: Question[];
}

/** A seeded random number generator (mulberry32): the same seed, the same numbers. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed from text (FNV-1a), such as a bank's id and a day. */
export function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * How many of `size` questions each section gives: in proportion to its
 * share of a full exam paper, by largest remainder, never more than its pool.
 */
export function quota(sections: readonly Section[], size: number): number[] {
  const total = sections.reduce((s, x) => s + x.pick, 0);
  const n = Math.min(size, sections.reduce((s, x) => s + x.pool, 0));
  const exact = sections.map((x) => (n * x.pick) / total);
  const counts = exact.map((e, i) => Math.min(Math.floor(e), sections[i].pool));
  const order = exact.map((_, i) => i).sort((a, b) => exact[b] - Math.floor(exact[b]) - (exact[a] - Math.floor(exact[a])) || a - b);
  for (let left = n - counts.reduce((s, c) => s + c, 0); left > 0; ) {
    for (const i of order) {
      if (left > 0 && counts[i] < sections[i].pool) {
        counts[i]++;
        left--;
      }
    }
  }
  return counts;
}

/**
 * A paper of `size` questions, drawn as the exam draws them: each section
 * its share, in section order. `size` defaults to a full exam paper.
 */
export function paper(bank: Bank, seed: number, size = bank.sections.reduce((s, x) => s + x.pick, 0)): Question[] {
  const rand = random(seed);
  const counts = quota(bank.sections, size);
  return bank.sections.flatMap((_, i) => shuffle(bank.questions.filter((q) => q.section === i), rand).slice(0, counts[i]));
}

/** The day's set: the same questions for everyone on that day (a "YYYY-MM-DD" key). */
export const daily = (bank: Bank, day: string, size = 10) => paper(bank, seedOf(`${bank.id}:${day}`), size);

/** One section's questions, or the questions with these ids, shuffled. */
export function drill(bank: Bank, seed: number, pick: { section?: number; ids?: readonly string[] }): Question[] {
  const ids = pick.ids && new Set(pick.ids);
  const chosen = bank.questions.filter((q) => (pick.section === undefined || q.section === pick.section) && (!ids || ids.has(q.id)));
  return shuffle(chosen, random(seed));
}

export interface Score {
  correct: number;
  total: number;
  marks: number;
  /** Marks out of the paper's total, in the exam's proportion. */
  max: number;
  passed: boolean;
  bySection: { section: number; correct: number; total: number }[];
}

/**
 * The score of a paper: each correct answer earns the exam's marks; the
 * paper passes at the exam's pass mark, scaled to its size (60 of 100
 * marks is 60% of any paper).
 */
export function score(bank: Bank, questions: readonly Question[], answers: readonly (number | null)[]): Score {
  const full = bank.sections.reduce((s, x) => s + x.pick, 0) * bank.exam.marks;
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  const bySection = bank.sections
    .map((_, s) => ({
      section: s,
      correct: questions.filter((q, i) => q.section === s && answers[i] === q.answer).length,
      total: questions.filter((q) => q.section === s).length,
    }))
    .filter((x) => x.total > 0);
  const max = questions.length * bank.exam.marks;
  const marks = correct * bank.exam.marks;
  return { correct, total: questions.length, marks, max, passed: marks * full >= bank.exam.pass * max, bySection };
}

/**
 * The questions to look at again: a wrong answer adds its question, a right
 * one takes it off. Oldest first, at most `limit`.
 */
export function review(list: readonly string[], questions: readonly Question[], answers: readonly (number | null)[], limit = 200): string[] {
  const out = list.filter((id) => !questions.some((q, i) => q.id === id && answers[i] !== null));
  questions.forEach((q, i) => {
    if (answers[i] !== null && answers[i] !== q.answer) out.push(q.id);
  });
  return out.slice(-limit);
}
