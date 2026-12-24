// Checks Loksewa's questions (src/lib/loksewa/check.ts), and that each
// subject file keeps to its own block of numbers (constitution.json 1001-1999,
// office-skills.json 2001-2999, …, electrical-engineering.json 15001-15999;
// content/loksewa/README.md). With another
// checkout's path, it also checks that no question published there has been
// removed or given another address:
//   node apps/tools/scripts/check-loksewa.mjs [path-to-main-checkout]
// With --next, it prints the next free number in each subject file instead:
//   node apps/tools/scripts/check-loksewa.mjs --next
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { checkKept, checkQuestions } from "../src/lib/loksewa/check.ts";

const here = fileURLToPath(new URL("../content/loksewa/", import.meta.url));
const list = (dir) => (existsSync(dir) ? readdirSync(dir) : []);
const files = (root) =>
  list(`${root}questions`)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ({ file: f, questions: JSON.parse(readFileSync(`${root}questions/${f}`, "utf8")) }));
const read = (root) => files(root).flatMap((f) => f.questions);

/** Each file's block: the thousand its first question's number is in. */
function blocks(subjects) {
  const problems = [];
  const owner = new Map();
  for (const { file, questions } of subjects) {
    if (!questions.length) continue;
    const block = Math.floor(Math.min(...questions.map((q) => q.n)) / 1000) * 1000;
    if (owner.has(block)) problems.push(`${file}: its numbers start in ${block}s, the block of ${owner.get(block)}`);
    owner.set(block, file);
    for (const q of questions) if (q.n <= block || q.n >= block + 1000) problems.push(`question ${q.n}: outside ${file}'s block, ${block + 1}-${block + 999}`);
  }
  return problems;
}

const subjects = files(here);
if (process.argv[2] === "--next") {
  for (const { file, questions } of subjects) {
    const last = Math.max(...questions.map((q) => q.n));
    console.log(`${file.padEnd(22)} next number ${last + 1} (${questions.length} questions)`);
  }
  process.exit(0);
}

const questions = subjects.flatMap((f) => f.questions);
const topics = Object.keys(JSON.parse(readFileSync(`${here}topics.json`, "utf8")));
const problems = [...checkQuestions(questions, topics), ...blocks(subjects)];
const before = process.argv[2];
if (before) problems.push(...checkKept(read(`${before}/apps/tools/content/loksewa/`), questions));
console.log(problems.join("\n") || `${questions.length} questions pass`);
process.exit(problems.length ? 1 : 0);
