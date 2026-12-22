/** Loksewa's content (content/loksewa/), as of the Nepal day the site is built on. */
import { nepalDay } from "@patro/core";
import topicNames from "../../../content/loksewa/topics.json";
import type { Localized } from "../quiz/quiz.ts";
import { live } from "./banks.ts";
import { commissions, type Exam, type LoksewaQuestion } from "./check.ts";

const files = <T>(glob: Record<string, unknown>) => Object.values(glob) as T[];
const order = Object.keys(commissions);

export const exams = files<Exam>(import.meta.glob("../../../content/loksewa/exams/*.json", { eager: true, import: "default" })).sort(
  (a, b) => order.indexOf(a.commission) - order.indexOf(b.commission) || a.slug.localeCompare(b.slug),
);
/** Every question published, the retired too: their pages say why. */
export const questions = files<LoksewaQuestion[]>(import.meta.glob("../../../content/loksewa/questions/*.json", { eager: true, import: "default" }))
  .flat()
  .sort((a, b) => a.n - b.n);
export const current = live(questions, nepalDay(Date.now()));

const named: Record<string, Localized> = topicNames;
/** The topics that have questions. */
export const topics = Object.keys(named)
  .map((id) => ({ id, name: named[id], questions: current.filter((q) => q.topic === id) }))
  .filter((t) => t.questions.length);
export const topicName = (id: string) => named[id];
