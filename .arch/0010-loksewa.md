# 0010: Loksewa practice, built on PSC's own exam schemes and syllabi

Status: **Phase 1 built** (2026-12-23); its first questions are in a pull
request, and the pages go live with them. This adds the first server to patro. It
changes `.arch/0001` §2 ("NO server … none in scope does") for one feature,
at the owner's request of 2026-12-23: "Loksewa it needs backend and may be
generate static content based of backend periodically".

## History of this record

| Draft | Design | Audit result |
|---|---|---|
| 1 | Questions in a service's database | 3.0 |
| 2 | Owner's choice: questions in git, reviewed as pull requests; a service for readers' reports only | 3.33 |
| 3 | Added the owner's "follow PSC's exam types and syllabi" instruction | 3.17 |
| 4 | Kharidar first; a guard over the whole content history | 3.5 |
| 5 | A simpler guard, all paper types, provincial staff nurse; audited with the code | 3.7 |
| 6 | This draft: the gate also builds the site, checks every source and kind, and outlives GitHub's API | 4.2 |

Every audit was independent, and drafts 1–4 all failed against the bar of 4.0.

What draft 4's audit found: the guard rejected ordinary merges, had no way to
recover, and stopped the calendar's deploy when it failed; Level I/II was
misread as difficulty; Kharidar's services left out Foreign Affairs.

Owner decisions on 2026-12-23:
- Exams must follow PSC's types, federal and provincial, and their syllabi.
- Research negative marking.
- **Gate only question changes, not the whole repo.** No branch protection on main for now.
- The staff nurse vacancy is provincial. "Make sure exam
  supports all types" (D1).
- Start implementing once these are folded in. The owner asked for this with
  the plan still short of the audit bar; the code is audited with it.

## Goal

A reader preparing for a Loksewa written test **picks the exam they are
sitting** and practises exactly that paper:

- its syllabus units, with practice on each;
- a mock test with the paper's count, marks, time, section split, pass mark
  and negative marking, each cited from that paper's syllabus;
- every question on its own page, with the answer, **why**, and **where it
  is written**;
- today's 10 for that exam, the same for every reader on the Nepal day, and
  shareable;
- their own mistakes, kept on the phone with no account;
- a way to report a mistake or suggest a question.

"Rational driven", the owner's words, holds for exams and questions alike:
**no exam rule is shown without its syllabus note, and no question is
published without a rationale and a source, checked as far as a machine
can.**

## What the research found (2026-12-23)

### PSC publishes its syllabi as data

The public JSON API at `https://psc.gov.np/front/course?page=N` lists 442
syllabi. Each records a service, level, post, open or internal type, and
one PDF per paper. **A course's `upload_date` does not change when its files
are replaced.** Course 670 still reads 2024-07-25, yet its PDFs are dated
2025-12-09 and carry note 18: "मिति २०८२/०८/२२ मा परीक्षा योजनामा संसोधन".

### Federal preliminary papers

Figures were read from each syllabus's scheme table and notes, and checked
against the raw Preeti text, whose digits are ! @ # $ % ^ & * ( ) for १–९
and ०.

| Post (course) | Services | Paper | Q × marks | Time | Pass (note) | Negative (note) | Sections |
|---|---|---|---|---|---|---|---|
| Kharidar, रा.प.अनं. द्वितीय (668) | Justice, Foreign Affairs, Administration, Audit, Parliament (joint; note 1) | GK & basic office skills | 50 × 2 | 45 min | 45 (11) | 20% (6) | GK: 5 units × 6, constitution at 3.4; office skills: 10 kinds × 2, some with pictures |
| Nayab Subba, रा.प.अनं. प्रथम (669) | Justice, Foreign Affairs, Administration, Audit, Parliament (joint) | GK & general mental ability | 50 × 2 | 45 min | 45 (10) | 20% (5) | GK units 1.1–1.11, with **no governance or constitution unit**; mental ability: verbal, quantitative, non-verbal with pictures |
| Section Officer, रा.प. तृतीय (670) | Foreign Affairs, Administration, Audit, Federal Parliament, **not Justice** | Administrative aptitude | 100 × 1 | 1 h 30 min | 45 (12) | 20% (7) | General awareness 50; aptitude 30; **English language 20**. Scheme amended 2082/08/22 |
| Staff nurse, Health Service, General Nursing, 5th level (271) | Nepal Health Service | Paper I: general awareness & public management 20 + job knowledge 30 | 50 × 2 | 45 min | 40 | 20% (5) | Paper II is written answers, out of scope |

**Negative marking, in the syllabi's own words.** Every syllabus read has
the same note: "वस्तुगत बहुवैकल्पिक प्रश्नको गलत उत्तर दिएमा प्रत्येक गलत
उत्तर बापत २० प्रतिशत अङ्क कट्टा गरिनेछ। तर उत्तर नदिएमा त्यस बापत अङ्क
दिइने छैन र अङ्क कट्टा पनि गरिने छैन।"

- On a 2-mark question, a wrong answer costs 0.4 marks and a blank costs
  nothing.
- **A pure guess among four options still gains 0.2 marks on average**
  (0.25 × 2 − 0.75 × 0.4). Ruling out one option raises that to 0.4. Exam
  pages state this arithmetic as arithmetic, not as advice.
- The syllabi do not say whether a paper's total can go below zero. Mocks
  show the computed total, labelled.
- GK questions are about 60% Level I and 40% Level II. **These are formats,
  not difficulty**: Level I is the plain four-option question; Level II is
  true/false, matching, fill in the blank, cause and effect, and odd one
  out, each still answered by one of four options.

### Provincial ("state level") exams

Seven provincial public service commissions set these, and also examine for
local government service:

| Commission | Site |
|---|---|
| Koshi | `psc.koshi.gov.np` |
| Madhesh | `ppsc.madhesh.gov.np` |
| Bagmati | `ppsc.bagamati.gov.np` |
| Gandaki | `ppsc.gandaki.gov.np` |
| Lumbini | `ppsc.lumbini.gov.np` |
| Karnali | `ppsc.karnali.gov.np` |
| Sudurpashchim | `psc.sudurpashchim.gov.np` |

- Their levels are तह, including सहायक तेस्रो, चौथो, पाँचौं and अधिकृत
  सातौं, नवौं, एघारौं. The level is stored as the syllabus words it.
- **Staff nurse, Koshi** (provincial and local service, General Nursing, 5th
  level; syllabus published 2083/08/16, for ads from FY 2083/84). Paper I is
  all job knowledge: sections A 20, B 20, C 10 questions × 2 marks, 45 min,
  pass 40, 20% negative (note 5). Paper II is written, 100 marks, pass 40.
  Then a computer skill test (10) and an interview (30). It differs from the
  federal staff nurse paper, which has 20 general-awareness questions.
- **Staff nurse, Madhesh** (the same post; syllabus in force from 2082/08/22,
  published 2082/08/24). Paper I is general awareness 10, public management
  10 and nursing 30 questions × 2 marks, 45 min, pass 40, 20% negative
  (note 5). Paper II is written, 100 marks, pass 40; then an interview (30).
  Its commission published the final list of accepted applicants for
  advertisements 633–634/2082-83 (local health service) on 2083/07/18.
- **So the same post is examined differently in each province**: Madhesh
  asks 20 general questions of 50, Koshi none, but 10 on its own laws.
- They publish PDFs and have no API.
- A technical syllabus (Madhesh, local service, assistant
  sub-engineer, 4th level) has the same 20% note (note 5), **but a pass mark
  of 40**. No provincial administration syllabus has been read yet.

### Text layers

- PSC's syllabi are typed in Preeti. The repo's converter
  (`apps/tools/src/lib/unicode/preeti.ts`) reads most of it but garbles some
  digit runs.
- Provincial PDFs and the Nepali constitution use Kalimati, which garbles
  similarly.
- **Every exam's figures are therefore transcribed by hand and checked
  against the rendered page.**

## What this is NOT

- **NOT a server the reader waits on.** Pages are static files. If the
  service is down, only the report form fails, and it says so.
- **NOT a content database.** Exams and questions live in git, under
  `apps/tools/content/loksewa/`.
- **NOT accounts or synced progress.** Progress stays in localStorage. The
  service stores nothing about the reader.
- **NOT user-generated content.** Reports go into the owner's queue and
  reach the site only as a reviewed change in git.
- **NOT machine marking of written answers.** They are self-checked (D1).
- **NOT questions for several exams at launch.** Phase 1's are for the
  Kharidar preliminary (D2); the two staff nurse exams show their scheme and
  units, and the few questions their syllabi share with it.
- **NOT branch protection.** The owner chose a guard on question changes
  only (D10).
- **NOT past papers yet** (D13). **NOT the business database**, and **NOT a
  cluster-wide Traefik change.**

## Worked examples

### An exam file, transcribed from its syllabus

`apps/tools/content/loksewa/exams/psc-kharidar.json` (shortened; the real
file has every stage and all 15 sections):

```json
{
  "slug": "psc-kharidar", "commission": "psc",
  "post": { "ne": "खरिदार वा सो सरह", "en": "Kharidar or equivalent" },
  "syllabus": { "pscCourse": 668, "pdf": "https://psc.gov.np/site_uploads/course/2024072511005966a2306b5a7ca.pdf",
                "sha256": "c9de995e…", "from": { "ne": "…", "en": "From FY 2081/82 advertisements" }, "checkedOn": "2026-12-23" },
  "stages": [
    { "en": "Stage I: preliminary examination", "papers": [
      { "type": "objective", "full": 100, "pass": 45, "minutes": 45, "questions": 50, "marks": 2, "negative": 0.2,
        "cite": { "scheme": "p. 1, table 1", "pass": "p. 2, note 11", "negative": "p. 2, note 6", "sections": "pp. 3–4" },
        "sections": [ { "unit": "1", "en": "Solar system and geography", "pick": 6, "topics": ["geo/solar", "geo/world", "geo/nepal"] } ] } ] },
    { "en": "Stage II: main examination", "papers": [
      { "type": "written", "en": "Office management", "full": 100, "pass": 40, "minutes": 150,
        "parts": [{ "questions": 12, "marks": 5 }, { "questions": 4, "marks": 10 }], "cite": { "scheme": "p. 1, table 2" } } ] },
    { "en": "Final stage", "papers": [ { "type": "practical", "en": "Computer skill test", "full": 10, "minutes": 15 }, { "type": "interview", "full": 30 } ] }
  ]
}
```

### A question

`apps/tools/content/loksewa/questions/constitution.json`:

```json
{
  "n": 1042, "slug": "right-to-live-with-dignity", "topic": "governance/constitution",
  "kind": "article", "lang": "both", "format": "choice",
  "q": { "ne": "सम्मानपूर्वक बाँच्न पाउने हक संविधानको कुन धारामा छ?", "en": "Which article of the Constitution gives the right to live with dignity?" },
  "options": [{ "ne": "धारा १६", "en": "Article 16" }, { "ne": "धारा १७", "en": "Article 17" },
              { "ne": "धारा १८", "en": "Article 18" }, { "ne": "धारा २२", "en": "Article 22" }],
  "answer": 0,
  "why": { "ne": "धारा १६ को शीर्षक नै 'सम्मानपूर्वक बाँच्न पाउने हक' हो; धारा १७ स्वतन्त्रताको हक र धारा १८ समानताको हक हुन्।",
           "en": "Article 16 is titled 'Right to live with dignity'; Article 17 is the right to freedom and Article 18 the right to equality." },
  "source": { "doc": "constitution", "article": 16, "clause": 1,
              "quote": "Every person shall have the right to live with dignity.", "nePage": 11 }
}
```

### A Kharidar mock

- 50 questions, drawn by the 15 sections' picks.
- A 45-minute clock.
- +2 marks for a right answer, −0.4 for a wrong one, 0 for a blank, rounded
  to the hundredth.
- The verdict names "PSC's pass mark for this paper: 45 of 100 (syllabus,
  note 11)". It is never shown as an official result.

### URLs

English pages sit under `/loksewa/en/…`, as with `/license/en/…`.

| Path | What |
|---|---|
| `/loksewa` | commissions: federal PSC, then the seven provinces |
| `/loksewa/psc-kharidar` | the exam: cited scheme, units, practice, mock, today's 10, mistakes |
| `/loksewa/topic/governance/constitution` | a topic's questions |
| `/loksewa/q/1042-right-to-live-with-dignity` | one question |

## Five more federal exams (2026-12-27)

Once psc.gov.np could be reached from the workspace, these were read from
the commission's own syllabus PDFs (the scheme and Paper I file of each
course; sha256 in each exam file):

| Exam | Course | Paper I | Units |
|---|---|---|---|
| Nayab Subba | 669 | 50 × 2, 45 min, pass 45 | GK 1.1–1.11 (30), mental ability 2.1–2.3 (20) |
| Section Officer | 670 | 100 × 1, 90 min, pass 45 | awareness 1.1–1.8 (50), aptitude 2.1–2.5 (30), English 3.1–3.3 (20) |
| Computer Engineer | 569 | 100 × 1, 90 min, pass 40 | awareness 25, reasoning 9+8+8, technical sections A/B/C 17/18/15 |
| Civil Engineer (building and architecture) | 576 | 100 × 1, 90 min, pass 40 | awareness 25, reasoning 9+8+8, 10 technical units by their marks |
| Electrical Engineer | 578 | 100 × 1, 90 min, pass 40 | awareness 25, reasoning 9+8+8, 10 technical units at 10% each |

- The engineers' awareness unit (25) prints no split by sub-unit, so it is one
  unit over its topics; its constitution is Parts 1–5, as written.
- New topics with no questions yet: non-verbal and spatial reasoning, data
  interpretation, three English ones, and one per technical unit. The 37
  engineering questions keep their topics (`engineering/civil` and so on),
  so they are in no exam yet; moving each into its unit is a question change
  for the owner to review.
- A written paper that differs by service (Nayab Subba's Paper III, Section
  Officer's English paper) says so (`varies`) in place of its parts.
- A topic may sit in only one unit of a paper (the check fails otherwise),
  since a question joins every unit that lists its topic.

## How the pages are laid out (2026-12-27)

The owner found the pages confusing, and asked for them to be clear, with
cards and icons, after looking at how quiz sites honoured on Awwwards show
a test. Their pattern, taken here: one question at a time on a card, with
the reader's place always in view, big answers, and a result screen.

- Every subject has one icon and one hue (`src/lib/loksewa/areas.ts`, the
  home page's line style), on the hub's cards, an exam's units, topic and
  question pages. `views/loksewa/Kit.astro` holds the sprite and the shared
  card, tile, trail and fact styles. A topic with no area fails the build.
- Hub: numbered steps, (1) exam cards with the paper's facts, (2) subjects as
  cards listing their topics with counts; saved mistakes show on top once
  there are any (read from the phone, never sent).
- Exam: a visible trail, the paper's facts as pills, the ways to practise as
  cards (the mock shows locked, with why, until it is ready), units as cards
  with Practise, then the rules with their syllabus notes.
- Quiz (`components/Quiz.astro`, shared with /license): the test's name, a
  progress bar and a dot per question that also moves to it; answers with
  lettered badges that turn to a tick or cross; the reason under "Why"; Back
  and Next kept at the bottom of a phone's screen; a skip in practice;
  A–D, ← and → on a keyboard; the score as a ring, each unit as a bar, and
  the answers to look at again as cards.
- Question: the options can be tried, and a right answer or a second try
  opens the answer; without a script the folded answer works as before.
- Titles, descriptions, canonicals and structured data are unchanged.

Then the owner asked whether real online MCQ exams had been studied. They
were (2026-12-27): the computer-based tests of India's NTA, CAT and CUET,
the GRE and the GED. What they share, and what the mock now does:

- A screen of rules before the clock starts (the exam hall's instructions);
  the clock runs from Start, cannot be paused, turns red in the last five
  minutes, and hands the paper in at zero.
- A question palette: a numbered button per question, its state shown by
  colour and shape with a key and counts. Answered, marked for review,
  seen but not answered, and not seen; in practice, right and wrong.
- Mark for review, and a marked answer still counts, as in NTA's tests;
  Clear answer, which matters under negative marking.
- Before handing in, a summary of those four counts with a way back to the
  first unanswered question (the GRE and GED review screens), in place of
  the second tap that ended a mock before.
- Practice keeps showing each answer at once; the exam's hint line says
  which kind of test it is.
- A timed test, beside practice, so the exam style can be used before a
  mock opens: 20 questions drawn as the paper is, in the paper's own pace
  of time (Kharidar: 45 minutes for 50, so 18 for 20), with no pass mark,
  since it is not the whole paper.


## Decisions

### Exams and syllabi

| # | Decision | Why |
|---|---|---|
| D1 | **An exam is a file transcribed from its syllabus,** listing every stage and paper. A paper's type is one of four: `objective` (practice, mock, today's 10, scored), `written` (question, model answer and marking points; the reader checks their own answer, never scored by machine), `practical` (timed practice where the syllabus gives a measurable rule, such as typing), `interview` (marks shown only). Phase 1 shows every paper and builds practice for `objective`; the others get practice when an exam that has content for them is added. It records commission, service, level, post, paper, the syllabus's files with their sha256, and the date it was read. The checks require that every scheme figure has a cite, that the picks add up to `questions`, and that `questions × marks` equals the full marks. The person checking compares every figure with the rendered page. | Rules differ by exam (45 against 40), so each shown figure needs its own source line. |
| D2 | **Order: the Kharidar preliminary first** (668), then staff nurse, from Madhesh's and Koshi's own syllabi, with a nursing reviewer (D9). Both provinces' exam files are in Phase 1, for their schemes. Then Nayab Subba (669), Section Officer (670) and provincial administration papers. | One exam done well beats three thin ones, and provincial and federal papers for the same post differ in content. |
| D3 | **A syllabus watcher** (`tools/loksewa/syllabi.py`) reads PSC's API and compares each registered exam's **file URLs and sha256** with the exam file. It also lists any course for the same post. The owner runs it monthly. For the provinces, it re-fetches each exam's recorded PDF URL and compares sha256. It is not in CI. | Upload dates miss real changes, as course 670 shows. |
| D4 | **A mock is the exact paper**: count, section picks, picture questions, English sections, marks, time, negative marking, pass mark. The Level I/II format mix is recorded by each question's `format`, but not yet drawn for. It is offered once every section holds at least 3× its pick, so two mocks share on average no more than a third of each section's questions. Until then the exam page offers unit practice and 20-question quick practice. | A paper missing sections is not that paper. The real sizes, 50 or 100, replace the first sketch of 20/50/100. |
| D5 | **The engine gains** `exam.negative`, the fraction of a question's marks lost per wrong answer, and a question's `source`, `page` and `lang`. **The player moved out of /license into `components/Quiz.astro`**, which both use. The day's set is now ranked (D11) for both, so /license's changed once. | Section picks already map onto `paper()`. |

### Questions and their checks

| # | Decision | Why |
|---|---|---|
| D6 | **A question has one topic, and an exam's sections list topics.** | One question serves every exam whose syllabus covers it. |
| | **Source rule for each topic family:** | |
| | • **Constitution and laws:** the current official text. Exam pages state the syllabus's rule that law counts as it stood 3 months before the exam. The quote is checked by machine. | |
| | • **Economy and statistics:** the Economic Survey or the National Statistics Office, with year and page, plus a `validUntil` date. A figure whose question names its census or survey needs no date, because it does not change. | |
| | • **Geography, history, society, science:** a government or Curriculum Development Centre publication, with page. World history and astronomy those do not cover cite a free textbook a reader can open, such as OpenStax, with its PDF page. | |
| | • **International organisations:** the organisation's own charter or website, or a government publication. | |
| | • **Current affairs:** a dated official source, plus `validUntil` where the answer can change. | |
| | • A web page has no page number, so the question records the day it was read (`readOn`). | |
| | • **Health and nursing:** Ministry of Health and Population or Department of Health Services protocols, or Nepal Nursing Council standards, with page. | |
| | • **Office skills and mental ability:** no outside source; a full worked solution instead. | |
| | **Expiry:** the daily build drops a question once its `validUntil` has passed. | |
| D7 | **The checks** (`apps/tools/src/lib/loksewa/check.ts`, run in CI on every build). A break names the question and the rule. | They prove citations and consistency, not answers. That is D9's job. |
| | • Four options, one answer; unique `n` and `slug`; the topic exists; `format` is `choice` (Level I) or `true-false`, `matching`, `blank`, `cause-effect`, `odd-one-out` (Level II). | |
| | • `lang` is `both`, `ne` or `en`. English-only questions are for English-language sections, such as 670's part C, and need `why.en`. All other questions need `why.ne`. `both` requires every field in both languages. | |
| | • `kind` is `article`, `fact` or `reasoning`. For `article`, which is always a `choice` question, the correct option names `source.article` and no other option does. For `reasoning`, `why` is a worked solution of at least two steps and no source is needed. | |
| | • **Numbers in options agree:** where an option's Nepali and English texts are a number (with an optional unit or धारा/Article), the values are equal. Dates and fiscal years are written in BS in both languages (२०८१/८२ and 2081/82). | |
| | • **The quote is in the article** (laws), after the same normalising on both sides: whitespace collapsed; line-break hyphens joined, keeping the hyphen; page numbers, the footer, amendment footnotes and private-use glyphs (U+F075, U+F03C) removed. | |
| | • `source.nePage` is required for a constitution question in Nepali. Picture questions, which the office-skills syllabus also allows, are not supported yet. | |
| D8 | **The quote check runs on content pull requests** (`content.yml`). The job installs poppler-utils (`apt-get`), downloads the Law Commission's PDF, verifies the sha256 pinned in `tools/loksewa/source.py`, splits it, and runs every check. The path filter covers the content and the code that checks it. It also builds the site with the questions. It also refuses a pull request that removes a published question or changes its slug. The full text is never committed. | No whole government work is republished in a public repo. A download outage delays a pull request, never the daily build. |
| D9 | **Every question is reviewed in both languages.** An independent agent checks each answer against its source and compares each question's Nepali with the rendered page named in `nePage`. Its findings go in the pull request. The owner reads the report, checks at least 10% in full, and merges. `nePage` is written only for pages that were compared. **Clinical (nursing) questions also need a named reviewer with nursing knowledge**, recorded in the pull request. Without one they are not published. | The Nepali text leads the product and prevails in law. A wrong clinical answer teaches something harmful, not just a lost mark. |
| D10 | **Only reviewed questions are published, and nothing else waits on it.** Before the build, `tools/loksewa/reviewed.py` walks main's first-parent history for commits touching `content/loksewa/questions/`, newest first. It publishes the questions of the first commit that is the merge (or squash) of a pull request whose `content` check passed and whose questions still pass the checks and build. Anything newer is left out, with a warning; with no such commit, no questions are published. Exams and topics are code, and are not gated. | A stray push simply doesn't go live, and the next reviewed merge clears it. There is no baseline to keep, and bad questions cannot block the calendar. If GitHub's API does not answer, the merges earlier runs found reviewed (kept in the workflow's cache) still count, and the calendar is built as usual; only with no cache as well are the questions left out of that build. The removal check compares with main, so a question deleted by a direct push is noticed by `ci` only if it breaks a rule: don't push to the questions. |
| | It needs `fetch-depth: 0`, `pull-requests: read` and `checks: read`. Content is merged by merge or squash, not rebase. | |
| | **What it does not cover:** a direct push can still change the code, including this script or how answers are shown. That follows from the owner's choice to gate questions only. And a merge publishes the whole folder as main then has it, so an earlier stray push goes live with the next reviewed merge; its warning in the run is the notice. | |
| D11 | **Today's 10** is drawn by section, each question ranked by `hash(exam:day:n)`. Kharidar has 15 sections, so the sections rotate by the same hash; a section with no questions leaves its share to the others. **A shared link carries its question numbers** (`#set=psc-kharidar:1014,2008,…`), so whoever opens it gets that set; if one has been retired since, the page says so and opens the rest. Correcting a question doesn't move the set; merging a batch can change that day's set for people arriving without a link. Questions are retired with a reason, not deleted; the `content` check refuses a deletion. | The shared set must not change, and a link that names its questions guarantees that without date rules. |
| | On the English page a question without English shows its Nepali, marked as Nepali for screen readers. Mistakes are kept per exam (`loksewa:<exam>:review`). | |

### Pages and readers

| # | Decision | Why |
|---|---|---|
| D12 | **Question pages** hold the answer, reason and cited clause in the HTML (a short quote, credited and linked), with `Quiz`/`Question` markup. Pages exist only in the languages written, and hreflang and the sitemap follow. The answer is folded, so a reader can try first, and needs no script. **A slug never changes** once published (D8), so no redirects are needed. A retired question's page says why. The quiz shares through `navigator.share`, falling back to WhatsApp; a question's page has plain WhatsApp, Viber and Facebook links. **Edge caching:** the owner extends Cloudflare's cache rule, which today covers `/calendar*`, to `/loksewa*` (and the other tools), and `image.yml`'s purge gains the `/loksewa` prefix. | Text in the HTML is what search reads. Copyright Act, 2059: Section 4 lists what is unprotected (ideas, news, judgments, administrative decisions and so on, but not statutes), and Section 40 vests government works in the Government of Nepal. So pages quote only the cited clause, with credit, as Section 17 allows. Without an edge rule, a share spike would land on the home node. |
| D13 | **Past papers** come only from a commission's own publication, with reuse terms, each marked. | Nothing unsourced. |
| D14 | **Offline** comes in Phase 3: a service worker keyed by build. | It is worth doing once content exists. |

### The readers' service (Phase 2)

| # | Decision | Why |
|---|---|---|
| D15 | **`cmd/loksewa`**, standard library only. `POST /api/loksewa/reports` and `/suggestions` append JSON lines to a small volume. The owner runs `reports`, `suggestions` and `done <id>` via `kubectl exec`. Both `serve` and the command line take a `flock` on the file. An Ingress path `/api/loksewa` routes straight to its Service: Traefik picks the longer path, so these posts never pass through nginx's body-stripping `/api/*` proxies. A NetworkPolicy admits only Traefik. | A tip queue needs no database. Losing it loses tips, not content, and that risk is accepted. |
| D16 | **Abuse limits.** Bodies are capped at 8 KB, with capped fields and a honeypot. The service takes at most 300 posts a day and a 5 MB queue, then answers 503. **Only Cloudflare can post:** a Cloudflare Transform Rule adds a secret header on `/api/loksewa/*`, and the service refuses requests without it, so posting straight to the origin's address fails. Someone rotating addresses can still use up a day's posts; that is accepted. Per-client limiting is a Cloudflare rate-limiting rule, one on the free plan, keyed by IP. The owner sets up both rules and the secret. | The load balancer hides the client address from Traefik, so draft 2's allow-list was dropped. The header closes the origin bypass draft 3's audit found. The caps protect the disk the business databases share. |
| D17 | **Deploying the service.** `deploy/k8s/deployer.yaml` (in this repo) adds `patro-loksewa` to the Role's resource names. The forced command accepts `<deployment> <digest>` for those two names and still accepts today's bare digest as `patro-web`, so it can be changed before `image.yml`; that is an owner change in `hh-ktm-cluster/scripts/patro-deploy`. The image `ghcr.io/binodta/patro-loksewa` is public, so no pull secret is needed. Its job runs only when `cmd/loksewa/` changes. | Today the deploy key patches only `patro-web` and takes a bare digest. |

## Where logic lives

| Concern | Place |
|---|---|
| Exams | `apps/tools/content/loksewa/exams/*.json` |
| Questions, topics | `apps/tools/content/loksewa/questions/*.json` (one file per subject, each with its own block of numbers), `topics.json`; how to add one: `content/loksewa/README.md` |
| Checks | `apps/tools/src/lib/loksewa/check.ts` + test (a failing fixture per rule); `scripts/check-loksewa.mjs` runs them |
| Exam + questions → a Bank per language; daily ranking | `apps/tools/src/lib/loksewa/banks.ts`, `content.ts`; JSON from `src/pages/loksewa/[bank].json.ts` |
| Engine, player | `apps/tools/src/lib/quiz/quiz.ts`, `src/components/Quiz.astro` |
| Official texts | `tools/loksewa/source.py` (downloads, verifies sha256, splits; nothing committed) |
| Syllabus watcher | `tools/loksewa/syllabi.py` |
| Pages | `apps/tools/src/views/loksewa/`, `apps/tools/src/pages/loksewa/` |
| Guards | `.github/workflows/image.yml` (D10, plus the purge prefix), `content.yml` (D8), `tools/loksewa/reviewed.py` (D10; standard-library Python) |
| Readers' service | `cmd/loksewa/`, `deploy/loksewa/`, `deploy/k8s/deployer.yaml` |
| Project rules | CLAUDE.md: the server exception, "Claude never merges a content pull request", the Layout and the Commands |

## External dependencies and scale

- **Reads** are static and edge-cached once D12's rule is set. A few hundred
  pages of about 3 KB are well within §3b.
- **CI calls:**
  - GitHub's API for D10: a few calls per run.
  - The Law Commission's CDN, on content pull requests only: 60 s timeout,
    3 tries.
  - psc.gov.np, never (D3).
- **The service:** a few posts a day; one replica with 16–32 MiB; read
  timeout 5 s, write 10 s; the caps in D16.
- **The page's report call:** 10 s timeout, no retry. On failure the text is
  kept and the reader is told.
- **Consistency:** the site reflects main as of the last build, and a shared
  today's 10 is fixed by its link (D11).
- **Credentials:** the D16 header secret (Cloudflare and a Kubernetes
  Secret, set by the owner). The service image is public.

## Implementation plan, by phase

**Phase 1: the Kharidar preliminary, live as static pages**

1. `source.py` (download, sha256 pin, footnote removal), `syllabi.py`,
   `reviewed.py`.
2. The Kharidar exam file, transcribed and checked against the rendered
   syllabus (D1); `topics.json`.
3. `check.ts` with a fixture per rule; `banks.ts`; the engine's
   `negative`. /license's tests stay green.
4. Pages:
   - hub, exam page, topic and question pages;
   - unit practice, quick practice, today's 10, mistakes, share;
   - the mock, which appears only when every section holds 3× its pick;
   - the negative-marking arithmetic;
   - sitemap, budget, `deploy/test.sh`, CLAUDE.md, the
     purge prefix.
5. `content.yml`, and D10's step in `image.yml`.
6. Questions, in reviewed pull requests (D9). **Launch at 100 questions
   covering at least 5 of the 15 sections**, including office skills, whose
   reasoning questions have worked solutions. The mock opens when every
   section holds 3× its pick: 150 questions.

**Phase 2:** the readers' service (D15–D17) and the report and suggest
forms. The next exam (D2).

**Phase 3:** more exams and provinces, toward 300–500 questions per exam;
offline (D14); past papers if sourced (D13).

## Success criteria

- [ ] The Kharidar exam page shows every scheme figure with its cite,
      matching the table above.
- [ ] A Kharidar mock has 50 questions by the 15 picks, 45 minutes, −0.4
      per wrong answer, and the pass mark cited as PSC's.
- [ ] No mock appears until every section holds 3× its pick.
- [ ] Each D7 rule has a failing fixture. A correct quote across an
      amendment footnote passes. A BS date question in both languages
      passes.
- [ ] Content from a direct push, a pull request's head pushed to main, or a
      merge whose `content` check failed is not published, while the rest of
      the site deploys. A normal merge or squash is published.
- [ ] A shared today's 10 link shows the same questions after a later merge.
- [ ] `syllabi.py`, given course 670's old and new file lists, reports the
      change.
- [ ] Every question's pull request records the Nepali page comparison.
      Nursing pull requests name the nursing reviewer.
- [ ] A pull request that removes a question or changes its slug fails.
- [ ] Every page is within budget, and the site builds with the service
      stopped.
- [ ] Phase 2: a post without the Cloudflare header gets 403; posts past the
      caps get 503; the honeypot drops bots; `done` and `serve` never
      interleave writes; the service deploys through the two-name forced
      command.
- [ ] Each phase passes an independent audit (≥ 4.0, no axis below 3).

## Verification plan

- `npm test --workspace @patro/tools`: checks, banks, daily ranking,
  negative marking, /license.
- Build, typecheck, budget; headless Chrome at 360 px in every mode.
- `reviewed.py`, run in a scratch repository with recorded API responses for each success-criteria
  case. Then live: a test pull request with a broken quote.
- `deploy/test.sh` on the image: the exam pages and a bank.
- Phase 2: `go test ./cmd/loksewa/...`; on the cluster, a post through
  400bc.com, a direct post to the origin (refused), then `reports` and
  `done`.

## Open questions

1. *Settled 2026-12-23:* the Copyright Act, 2059, Section 17 allows citing
   portions of a published work for fair use with its source named, which is
   what D12's quotes do.
2. *Settled 2026-12-23:* the owner will have a nurse review the nursing
   questions (D2, D9), named in each pull request with their consent.
