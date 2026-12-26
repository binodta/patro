# Loksewa content: how to add a question

The design is `.arch/0010-loksewa.md`. This page is the short version for
whoever writes the next questions.

## What lives here

| Path | What |
|---|---|
| `exams/<exam>.json` | One exam, transcribed from its commission's syllabus: every stage and paper, and the units of its multiple-choice paper. Each unit lists the topics it draws on. |
| `questions/<subject>.json` | The questions of one subject, as a list. A question belongs to one topic and serves every exam whose units list that topic. |
| `topics.json` | Every topic's id and its Nepali and English name. |

## Subject files and their numbers

Each subject file has its own block of question numbers, so a number says
where its question lives. `node apps/tools/scripts/check-loksewa.mjs` fails
on a number outside its file's block.

| File | Numbers | Topics |
|---|---|---|
| `constitution.json` | 1001–1999 | `governance/constitution` |
| `office-skills.json` | 2001–2999 | `skills/*` (office skills, with worked solutions) |
| 3001–3999 | free | for the next subject, such as general mental ability |
| `geography.json` | 4001–4999 | `geo/solar`, `geo/world`, `geo/nepal` |
| `history.json` | 5001–5999 | `history/nepal`, `history/world` |
| `society.json` | 6001–6999 | `society/nepal` |
| `economy.json` | 7001–7999 | `economy/nepal` |
| `science.json` | 8001–8999 | `science` |
| `health.json` | 9001–9999 | `health/public` |
| `environment.json` | 10001–10999 | `environment` |
| `world.json` | 11001–11999 | `world/organisations` |
| `current.json` | 12001–12999 | `current` |
| `computer-engineering.json` | 13001–13999 | `engineering/computer` (worked solutions) |
| `civil-engineering.json` | 14001–14999 | `engineering/civil` (worked solutions) |
| `electrical-engineering.json` | 15001–15999 | `engineering/electrical` (worked solutions) |

A new subject takes the next free block, such as 3001 or 16001, in a new file.

## Adding a question, step by step

1. **Pick the file** for its subject from the table, and check that its
   topic is in `topics.json`. If it is not, add the topic there first, with
   its Nepali and English name, and list it in the exam units that cover it.
2. **Take the next number** for that file:
   `node apps/tools/scripts/check-loksewa.mjs --next`.
3. **Copy a template** below to the end of the file's list, and fill it in.
4. **Run the checks:** `node apps/tools/scripts/check-loksewa.mjs`. A
   problem names the question and the rule.
5. **Open a pull request.** Each question is reviewed against its source in
   both languages, and clinical questions by a named nursing reviewer
   (`.arch/0010`, D9). Only the owner merges question pull requests, and only
   merged, reviewed questions are published (D10).

## The rules, in short

The checks (`src/lib/loksewa/check.ts`) enforce most of these:

- **Four options, one answer.** `answer` counts from 0.
- **`n` and `slug` are unique, and never change once published.** The slug
  is lower-case words joined by hyphens, and is part of the question's
  address (`/loksewa/q/1042-right-to-live-with-dignity`).
- **`lang`:** `both` (every field in Nepali and English), `ne`, or `en` (only
  for English-language exam sections).
- **`format`:** `choice` for a plain question (Level I), or `true-false`,
  `matching`, `blank`, `cause-effect`, `odd-one-out` (Level II).
- **`kind`:**
  - `article`: about a constitution article; `source.article` is required,
    and only the right option names it.
  - `fact`: needs a `source`, an official publication with its page or, for
    a web page, the day it was read (`readOn`).
  - `reasoning`: no source, but `why` is a worked solution of at least two
    steps.
- **`why`** says why the answer is right and, where it helps, why the others
  are wrong.
- **Numbers agree** between the Nepali and English options. Dates and fiscal
  years are BS in both: २०८१/८२ and 2081/82.
- **Figures and current affairs** carry `validUntil` (an AD date). The
  daily build drops the question after it.
- **Correct or retire, never delete.** To take a question down, add
  `"retired": { "ne": "…", "en": "…" }` with the reason. Its page stays and
  says why.

## Templates

A fact from an official publication:

```json
{
  "n": 7015,
  "slug": "short-lower-case-words",
  "topic": "economy/nepal",
  "kind": "fact",
  "lang": "both",
  "format": "choice",
  "q": { "ne": "…?", "en": "…?" },
  "options": [
    { "ne": "…", "en": "…" },
    { "ne": "…", "en": "…" },
    { "ne": "…", "en": "…" },
    { "ne": "…", "en": "…" }
  ],
  "answer": 0,
  "why": { "ne": "…", "en": "…" },
  "source": {
    "doc": "short-id",
    "title": { "ne": "प्रकाशनको नाम", "en": "Publication's name" },
    "url": "https://….gov.np/…#page=12",
    "page": 12
  }
}
```

A reasoning question, with a worked solution and no source:

```json
{
  "n": 2051,
  "slug": "short-lower-case-words",
  "topic": "skills/verification",
  "kind": "reasoning",
  "lang": "both",
  "format": "choice",
  "q": { "ne": "…?", "en": "…?" },
  "options": [
    { "ne": "…", "en": "…" },
    { "ne": "…", "en": "…" },
    { "ne": "…", "en": "…" },
    { "ne": "…", "en": "…" }
  ],
  "answer": 2,
  "why": { "ne": "पहिलो चरण। दोस्रो चरण।", "en": "First step. Second step." }
}
```

For a constitution question, copy one from `constitution.json`: it needs
`source.article`, `source.quote` (checked against the official text on
content pull requests) and `source.nePage`.

## Adding an exam

`tools/loksewa/psc-syllabi.tsv` lists every syllabus the Public Service
Commission published at psc.gov.np/front/course (442 when it was read):
its id, service, group, level, post and kind of competition. Pick the next
exam from it, then open that syllabus's PDF.

The engineering subject files hold calculation questions whose worked
solution is their proof, so they need no syllabus. Their topics wait for the
exams whose units list them (civil, computer and electrical engineering
posts); until then they are practised on their topic pages.

An exam file is transcribed by hand from its commission's syllabus PDF, with
a cite for every figure; see `.arch/0010`, D1, and `exams/psc-kharidar.json`
for a whole one. The checks require that the units' picks add up to the
paper's questions, and that questions × marks equal its full marks. The
exam's page appears with its scheme and units at once; its practice modes
open as its units gain questions, and its mock test once every unit holds
three times its pick.
