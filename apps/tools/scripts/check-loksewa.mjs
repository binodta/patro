// Checks Loksewa's questions (src/lib/loksewa/check.ts). With another
// checkout's path, it also checks that no question published there has been
// removed or given another address:
//   node apps/tools/scripts/check-loksewa.mjs [path-to-main-checkout]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { checkKept, checkQuestions } from "../src/lib/loksewa/check.ts";

const here = fileURLToPath(new URL("../content/loksewa/", import.meta.url));
const list = (dir) => (existsSync(dir) ? readdirSync(dir) : []);
const read = (root) =>
  list(`${root}questions`).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync(`${root}questions/${f}`, "utf8")));

const questions = read(here);
const topics = Object.keys(JSON.parse(readFileSync(`${here}topics.json`, "utf8")));
const problems = checkQuestions(questions, topics);
const before = process.argv[2];
if (before) problems.push(...checkKept(read(`${before}/apps/tools/content/loksewa/`), questions));
console.log(problems.join("\n") || `${questions.length} questions pass`);
process.exit(problems.length ? 1 : 0);
