/** /loksewa/<exam>.<lang>.json: the questions of one exam, for the quiz. */
import type { APIRoute, GetStaticPaths } from "astro";
import { bankOf } from "../../lib/loksewa/banks.ts";
import type { Exam } from "../../lib/loksewa/check.ts";
import { current, exams } from "../../lib/loksewa/content.ts";
import type { Locale } from "../../lib/site.ts";

export const getStaticPaths = (() =>
  exams.flatMap((exam) => (["ne", "en"] as const).map((lang) => ({ params: { bank: `${exam.slug}.${lang}` }, props: { exam, lang } })))) satisfies GetStaticPaths;

export const GET: APIRoute<{ exam: Exam; lang: Locale }> = ({ props }) => Response.json(bankOf(props.exam, current, props.lang));
