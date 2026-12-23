# 0008: Land area converter at 400bc.com/land

Status: accepted, 2026-12-22.

## Goal

Anyone buying, selling or reading a lalpurja in Nepal can turn an area in
one system into every other at once: ropani-aana-paisa-daam (the hills
and the Valley), bigha-kattha-dhur (the Terai), square feet and square
metres, with acres and hectares beside them. It is the second tool on
400bc.com, after the calendar, and it follows the calendar's rules: no
ads, no analytics, no account, no server, pages that load in a few KB.

## What it is NOT

- Not a valuation or price tool: no rates per ana, no market data.
- Not a survey tool: it does not measure plots, draw maps or compute an
  area from sides. Area in, area out.
- Not the official record. The lalpurja's figure is; the footer says so.
- Not a source of units beyond the two land systems and four metric or
  imperial ones. Local variants (a "Kathmandu" vs "Terai" aana, a dhur of
  another size) are not offered: the Survey Department's definitions are
  the only ones used.
- Not a separate repo or image. It is a workspace of this repo and is
  copied into the same nginx image as the calendar (see "Where it lives").

## Examples

| Input | Output |
|---|---|
| 1 ropani | 0 bigha 1 kattha 10.05 dhur; 5,476 sq ft; 508.737 m² |
| 1 bigha | 13 ropani 5 aana 0 paisa 0.04 daam; 72,900 sq ft; 6,772.63 m² |
| 10 kattha | 6-10-2-0.02 (ropani-aana-paisa-daam); 36,450 sq ft |
| 2 ropani 5 aana 1 paisa 3 daam | the same back, after a round trip through sq ft |
| `५४७६` typed in sq ft (Nepali digits) | 1-0-0-0 |
| `12a` | "Type a number." and nothing else changes |

`/land/ropani-to-square-feet` opens on "1 ropani = 5,476 square feet" with
a table from 1 to 100 ropani.

## The units

Every unit is an exact number of square feet: a ropani is 74 ft × 74 ft
(5,476) and splits 16 aana, 64 paisa, 256 daam; a bigha is 270 ft × 270 ft
(72,900) and splits 20 kattha, 400 dhur. Metric figures come from the
international foot (0.3048 m), so 1 ropani is 508.737 m². Sites that give
508.72 rounded the foot. Checked against Wikipedia's "Nepalese customary
units of measurement" and two Nepali banks' and portals' converters.

All arithmetic is in `apps/land/src/lib/units.ts`, tested in
`units.test.ts`. A split into ropani-aana-paisa-daam is counted in
hundredths of a daam, so 3.999 daam rounds to the next paisa, never to
"4.00 daam".

## Design

- `apps/land`: Astro, `base: "/land"`, static, like `apps/web`. Nepali at
  `/land`, English at `/land/en`, with hreflang between them.
- Pages: the converter, and one page per searched pair (`lib/pairs.ts`:
  ropani to square feet, bigha to kattha and ten more) with the answer in
  the first line, the same converter, and a table. Both languages. A
  sitemap at `/land/sitemap.xml`.
- The converter is a form of text inputs (`inputmode="decimal"`), filled
  at build time for the page's own amount, so it reads correctly with no
  script. `scripts/land.ts` (1.1 KB gzipped) rewrites the other groups on
  each keystroke. Inside a group the boxes add up (2 ropani 5 aana); when
  typing moves to another group, that group's other boxes are reset to 0
  first, so "1 bigha" is not "1 bigha plus last time's 3 kattha".
- Numbers: Nepali digits on Nepali pages, lakh grouping (1,07,639.1), no
  `Intl` (as the calendar's rule says, browsers differ).
- Look: the calendar's paper and ink, a green accent of its own, system
  fonts only (0 bytes of web font). Its own share image (`public/og-*.png`).
- Budget: the calendar's (`.arch/0001` §3b). `npm run budget` checks four
  land pages too; each is about 4.5 KB gzipped for its first view.

## Where it lives (and what changed in 0007)

`.arch/0007` planned to move the home page into an image of its own when a
second tool shipped. The owner chose instead to keep this tool in the
patro repo and image: one build, one image, one deploy. So:

- `deploy/Dockerfile` copies `apps/land/dist` to `/land` beside
  `/calendar`, and all of `apps/web/root/` (the home page and now
  `robots.txt`) to the root.
- `deploy/nginx.conf` serves `/land` with its own 404 page, and
  `/robots.txt` from the root. `home.mjs` writes that `robots.txt` with
  both sitemaps.
- The Ingress already sends all of 400bc.com to this image; nothing
  changes in the cluster.

Splitting the image becomes worth it when a tool needs another stack, or
another release rhythm than the calendar's daily rebuild.

## Phases

1. (this) The converter, twelve pair pages in two languages, the sitemap,
   home-page link, image and checks.
2. Later, if searches ask for it: more pairs (dhur to aana, sq m to
   ropani), and an "area from sides" helper for a rectangle.

## Verification

- `npm test`: units (defining sizes, metric, both splits, rounding carry,
  parsing) and formatting (lakh grouping).
- `npm run typecheck`, `npm run build`, `npm run budget`.
- `deploy/test.sh`: `/land` and `/land/en` in their languages, a pair page
  in each digit script, the 404, the sitemap, and `robots.txt` naming both
  sitemaps.
- In a browser at 360 px: no sideways scroll, no tap target under 24 px,
  and typing in each group gives the figures in "Examples".

## Second pass: every tool (2026-12-22)

`apps/land` became `apps/tools`, which owns the site root: the home page
(moved from `apps/web/scripts/home.mjs`), `robots.txt`, one `/sitemap.xml`,
the 404 page, and every tool at `/<tool>` and `/<tool>/en`, listed in
`src/lib/tools.ts`: land, preeti, unicode, words, gold, forex, fuel, tax,
emi, units, photo. Each tool's logic is in `src/lib/<tool>/` with tests.

- Preeti: our own converter over the font's key layout (the reference
  converter we checked is CC BY-NC-SA, so none of its code is used).
- Units: from the Standard Measurement and Weight Act, 2025 (1968).
- Tax: the 2083/84 slabs as tax publishers summarise the Finance Act 2083;
  the IRD's own schedule could not be read. The page says to check IRD.
- Photo: in the browser only; presets are common sizes, labelled as such.
- Prices: read at build time for the first view, then from nginx's cached
  proxies `/api/gold` (FENEGOSIDA), `/api/forex` (NRB app-rate),
  `/api/fuel` (NOC), an hour fresh, served stale up to 30 days. Gold and
  fuel send no CORS header; proxying also keeps readers' requests on
  400bc.com. The pod's network policy now allows DNS and HTTPS out.

## Third pass: documents (2026-12-22)

- `/pdf` (images to one PDF under a size limit) and `/compress` (images
  under a KB limit) run in the browser only. Each image is saved at
  "1080p" by default: the shorter side 1,080 px, the longer at most
  1,920, never enlarged (`lib/photo/photo.ts` `fitSize`). JPEG quality is
  lowered first, then the pixels in steps, until the file fits. The PDF
  (`lib/pdf/pdf.ts`) and ZIP (`lib/pdf/zip.ts`) writers are our own, a
  few dozen lines each, tested and opened with poppler.
- `/pdf-form` fills a PDF's own fields and places text, ticks, dates and
  a signature (its white paper removed) anywhere. It is the site's one
  page with libraries, chosen by the owner over a fields-only version:
  pdf.js (Apache-2.0) to draw pages and find fields, pdf-lib (MIT) to
  write. About 690 KB gzipped, fetched only when a PDF is opened; the page
  itself is under 6 KB. pdf-lib's fonts cannot write Devanagari or shape
  it, so such text is drawn by the browser and stamped as an image; a
  form with such a field is flattened first, so its boxes cannot cover
  the text. nginx serves pdf.js's worker (`.mjs`) as JavaScript.
- Share images for every tool come from `scripts/og.mjs`.
- `deploy/resolver.sh` passes nginx only IPv4 DNS servers: a link-local
  IPv6 one (`fe80::1%eth0`) stopped nginx from starting.

## Fourth pass: money, bills, study and travel (2026-12)

Each figure these tools use comes from the body that sets it, read from its
own publication; third-party calculators served only as a cross-check.

| Tool | Figures | Source |
|---|---|---|
| /share | Broker commission slabs, at least Rs 10; SEBON fee 0.015%; DP Rs 25; capital gains tax 5% / 3.75% for a resident person | SEBON's revision of Jestha 1, 2081; the Gazette notice of 22 September 2026 (31 Bhadra 2083) |
| /ipo | Bonus and right price adjustment; 10-unit IPO lots | NEPSE practice; no published formula for both at once, so the right is applied first |
| /gpa | NEB grades A+ 4.0 to D 1.6, NG below 35% | NEB's grading system. No GPA-to-percentage formula exists, so none is given |
| /cgpa | Credit-weighted semester GPAs | The method TU, KU and PU share. No percentage scale, each university has its own |
| /nea | Household single-phase tariff, 5 A to 60 A | The Electricity Regulatory Commission's tariff order of 2078 Kartik 08, in force from Poush 2078 (erc.gov.np); VAT of 1% above 150 units by the Cabinet's decision of Poush 1, 2083, counted as in the Inland Revenue Department's electricity VAT directive, 2083 |
| /vehicle-tax | Private vehicle tax by cc and by EV power or price, 7 provinces | Schedule 2 of each province's Finance Act, 2083, from the province's own site |
| /bus-fare | 280 inter-province routes; Rs 3.52 / 3.61 / 3.89 per km | DoTM's notice of 2083/03/18; route data from its fare search page, every row checked against the notice's PDF by `tools/fares/build.py` |

Left out on purpose: NEA's early-payment rebate and late fee; vehicle
renewal fees, late fines and the age surcharge (they differ by province);
provincial and district bus fares. These rates change by notice, so each
page names its source and date, and a new notice means editing the table
(or re-running `tools/fares/build.py`) and redeploying.

## Fifth pass: the licence test and a shared quiz engine (2026-12)

`/license` is practice for the driving licence written test, over the
Department of Transport Management's own question collections for
2082/83: category A/K (motorcycle, scooter, moped) and category B (car,
jeep, van), 500 questions each. `/license/ak` and `/license/b` list every
question with its answer, for study and for search.

- **The exam, as DoTM sets it.** Each collection's "instructions to
  offices" fix the test: 25 questions drawn 6, 5, 3, 2, 3 and 6 from its six
  sections (pools of 130, 90, 80, 30, 60 and 110), 4 marks each, 30
  minutes, 60 marks to pass. The mock test is drawn and scored the same way.
- **Data from the PDFs, checked.** `tools/license/build.py` reads the
  English edition's table (`parse.py`: words by position from `pdftotext`,
  row and answer-column rules from the page drawn at 72 dpi) and writes
  `apps/tools/public/license/{ak,b}.json` and the signs. It writes nothing
  unless all 500 questions read with four options and one tick each, the
  sections hold DoTM's pools, every picture belongs to one question, and
  the Nepali edition ticks the same answer. Two misprints in the B
  collection and one in A/K are fixed by name in `CATEGORIES`. Section
  boundaries are checked against the PDF's own section headings.
- **Where DoTM's editions disagree** (7 A/K questions, 2 B), `REVIEW`
  records the option each edition ticks, which answer is followed and why;
  the page shows that reason under the question. The build checks each
  entry's recorded ticks against both PDFs, so a misreading stops it, as
  does a new disagreement. Two more entries record ticks that differ only
  in letter: B 379, whose options the Nepali edition orders differently
  (both tick "No"), and A/K 454, which both editions answer "keep left" in
  their own wording. Misprints are fixed as each row is read, and no
  question may hold a section heading's words (B 220 once did). A random
  sample of 24 stored answers was checked against the PDFs' ticks by eye:
  all matched.
- **English text on both pages.** The Nepali edition's Kalimati font maps
  some letters wrongly in its text layer (व reads as ि), and no Nepali OCR
  is installed, so the Nepali page shows DoTM's English questions with a
  Nepali interface, and says why. Nepali questions wait for clean text.
- **Signs** are drawn from the page itself at 3x (a picture taken out of
  the PDF loses its transparency mask) and reduced to a 128-colour palette:
  about 5 KB each, named by content and cached as immutable.
- **No account, no server.** The bank (about 28 KB gzipped) is fetched
  when a test starts. Wrong answers are kept in localStorage per bank until
  answered right. The day's 10 are seeded by the Nepal day, so everyone
  gets the same set, and it can be shared.

`src/lib/quiz/quiz.ts` is the engine, written for any bank in this shape,
not for driving alone: seeded draws by section quota (the exam's 25, the
day's 10, or any other size), drills by section or by id, scoring
with the pass mark scaled to the paper, and the review list. Options are
never shuffled: "All of the above" and "Both (A) and (B)" depend on their
order. A Loksewa bank, exported from its own content store, is meant to
reuse it unchanged; that store and its schedule get their own record.
