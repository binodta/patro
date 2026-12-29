# 0001 — Nepali calendar: web, mobile app, and home-screen widgets

Status: proposed, 2026-12-22 (BS 2083 Poush 7).
Name: **patro** (repo `github.com/binodta/patro`), decided by the owner on
2026-12-22. Domain: **400bc.com**, with patro at the root. np-search, the earlier project on
that domain, is scrapped (owner, 2026-12-22).

This is the design of record for a standalone Bikram Sambat calendar, in its
own repo, with three surfaces: a website, an iOS/Android app, and home-screen
widgets. It takes over the calendar code from np-search, which is scrapped
(only its calendar code and decisions carry forward). np-search's
`.arch/0009-bikram-sambat.md` and `docs/BS-CALENDAR-PLAN.md` are the prior
decisions, and every rule from them that still applies is carried here (§3).
The product brief comes from an earlier planning conversation (§1a).

---

## 1. Goal

Anyone can open the Nepali calendar on the web, in an app, or at a glance on
their home screen, and see the BS date, the tithi, festivals and public
holidays. They can also convert any date between BS and AD, and subscribe to
holidays in their own calendar app. All of it works offline, and nothing
disagrees with anything else, because every surface reads data generated from
one Go engine.

**Positioning:** Hamro Patro and Nepali Patro already own this space, but
their sites are slow and covered in ads. patro wins by being **the fastest,
cleanest Nepali calendar online**, especially on cheap phones and slow data.
Speed is a feature with a budget (§4b), not a hope.

## 1a. The product brief (from the planning conversation)

The first release is deliberately small:

1. **The homepage is today.** The BS date is shown large, with the AD date,
   tithi, weekday and any holiday underneath.
2. **Month view.** A BS grid that also shows AD dates, tithis and public
   holidays, with previous and next arrows.
3. **Date converter.** BS ↔ AD, built into the same page rather than a
   separate tool.
4. **Festival list.** Upcoming festivals and holidays with a countdown
   ("दशैं ४२ दिनमा" / "Dashain in 42 days").

The features meant to make people choose patro:

- **Subscribe** to Nepali holidays in Google or Apple Calendar (ICS), for
  offices and for Nepalis abroad.
- **Shareable date links** such as `/2082/09/07`, showing the date in both
  calendars. They work well in chats and for SEO.
- **A printable month page** for offices and shops.

Later: an age calculator, a days-between-dates tool, widgets (Phase 2 here),
and holiday data for KharchaPana.

## 2. Scope boundaries: what this is NOT

- It is **NOT a personal calendar** (changed in part by `.arch/0024`: a
  reader's own events, kept only on their device). There are no reminders,
  accounts or sync. That was deferred by the owner on 2026-12-22. So there
  are no user data, no auth and no backend database.
- It does **NOT compute the panchanga.** Tithi, festivals and saait are
  published data, passed through verbatim. Nothing is computed from an
  ephemeris, and no festival text is composed or reworded (`.arch/0009` §6). The
  one exception is the kundali tool, which feeds nothing back (`.arch/0011`).
- It has **NO server.** Every surface reads static, generated files. A server
  appears only when a concrete feature needs one, and none in scope does.
- Clients do **NOT carry a BS table or BS rules.** They look dates up in
  generated data (§3, D2).
- It does **NOT pretend provisional years are official.** BS 2085+ is
  labelled everywhere a date is shown (`bsdate.Provisional`).
- It does **NOT invent festivals past the data window.** A year with no
  festival data shows the grid with no names, which is a valid answer
  (`.arch/0009` §5).
- It has **NO rashifal, news, ads, or analytics SDKs** in v1. Being free of
  ads is the product (§1), not a phase.
- Its design is **NOT a showcase that costs speed.** It takes Awwwards-level
  art direction, but every animation and font fits the budget in §4b, and
  "fast on a cheap phone" wins any conflict.
- It does **NOT keep two copies of the engine.** np-search is scrapped, so
  patro becomes the only home of the month table. Its Go module is the one
  source for every surface. Two copies of the month table is the exact
  failure np-search's design existed to prevent.

## 3. Prior decisions carried over, and the one deliberate change

Carried over unchanged from np-search:

- The month-length table (BS 1992–2090) is data ported from Sajilo (MIT). The
  GPL-3.0 Go libraries and `sonill/nepali-dates` (off by one day for BS
  2081–83) stay rejected. The record is in `THIRD_PARTY_ATTRIBUTIONS.md`.
- "Today" is **always the Nepal calendar day**, on every surface and for
  every user, abroad included. That was confirmed by the owner on 2026-12-22,
  and there is no per-device setting. It is a fixed +05:45 with no tz
  database. An instant after 18:15 UTC is already tomorrow
  (`FromGregorianInNepal`).
- Tithi is printed data. A holiday is never shown by colour alone.
- **The source's `holiday` flag is a red-day flag.** It is set on every
  Saturday (52 a year in BS 2082 and 2083) as well as on public holidays. So
  on a Saturday it cannot say whether a festival there is a public holiday.
  `holidays.ics` therefore leaves Saturdays out, and the festivals feed keeps
  them. **Superseded for years with an official list** (`.arch/0002`, BS 2083
  onward): the government's list decides holidays there, Saturdays included,
  and the seed's flag is the fallback for other years.

**The deliberate change.** np-search's rule is *"never ship the table to
JS"*. The reason behind it is that a second copy can disagree with the first.
A widget must show the right date at midnight with no network, so it cannot
ask a server. This design keeps the reason and changes the mechanism:

- **D2. Clients get generated lookup data, never a table or an algorithm.**
  `patro-gen`, the one program that imports `bsdate`, emits each month's AD
  start date and length. A client finds the month whose `start_ad` ≤ today
  and takes the difference in days, which is plain date arithmetic with no BS
  knowledge. The data is a build artifact, never hand-edited. Every client
  runs a golden test against a fixture of every day in the range, generated
  from Go.
- **The way back:** if a client ever needs logic beyond this lookup, it moves
  into the generator, not the client.

## 3a. The web surface: URLs and "today" on a static site

**URLs** (Nepali at the root, English under `/en`, matching np-search's
default-Nepali rule):

| URL | Page |
|---|---|
| `/` | Today, with the converter and the upcoming festivals on the same page |
| `/2082/09` | The month view (`/2082/9` redirects to it) |
| `/2082/09/07` | A shareable day: BS and AD, tithi, festival, holiday |
| `/2082` | The year view |
| `/festivals` | Upcoming festivals and holidays with countdowns |
| `/subscribe` | ICS links with Google, Apple and Outlook instructions |
| `/en/...` | The same pages in English |

**What gets pre-rendered**, because the Pages free plan allows 20,000 files
per site:
- Every month from 1992 to 2090, in two languages: about 2.4k files.
- Every day from BS 2075 to 2090, in two languages: about 11.7k files.
- Days outside that window go to one `noindex` fallback page that renders
  from `range.json` in the browser, so the link still works.
- Widening the window later means a paid plan (100k files) or an edge
  function, decided only if old-day links prove to matter.

**"Today" on a static site.** A pre-built homepage goes stale at Nepal
midnight. Two layers fix this:
1. A scheduled CI rebuild and deploy every day at **18:16 UTC**, so the HTML
   is correct for search engines and for visitors with JS off. The page is
   served with `Cache-Control: max-age=300`.
2. A tiny inline script (the `today()` lookup, under 2 KB) checks the Nepal
   day on load. If the HTML is stale, it re-renders the hero and the
   countdowns. Countdowns ("in 42 days") are always computed on the client,
   because they change every day.

## 3b. Performance budget: the edge over the competition

Measured on a Moto G Power-class phone over Lighthouse's "Slow 4G" profile,
and enforced in CI with Lighthouse CI:

| Metric | Budget |
|---|---|
| LCP on `/` and on a month page | under 1.5 s |
| JS shipped on `/` | under 30 KB gzipped (month pages under 50 KB) |
| Total transfer for the first view | under 150 KB |
| Fonts | one Devanagari plus one Latin family, subset, `font-display: swap`, at most 2 files preloaded |
| CLS | under 0.05 |
| Motion | CSS and `transform`/`opacity` only. No WebGL, canvas, or scroll-jacking. Honours `prefers-reduced-motion` |

## 3c. Design direction: Awwwards-inspired, inside the budget

Take the **art direction** of Awwwards sites, not their weight:

- **Typography is the hero.** The BS date is set very large in a
  characterful Devanagari face, with the AD date, tithi and weekday as a
  quiet secondary line. An editorial, poster-like layout rather than a
  widget dashboard.
- **A bold grid, generous whitespace, one accent colour** for holidays,
  always with words too (§3). A light paper theme and a dark theme.
- **Purposeful micro-motion:** the month changes with a short slide, the
  day you tap expands, and the countdown digits roll. All of it is cheap CSS
  under §3b.
- **A print stylesheet** for `/2082/09`: an A4 landscape month for offices
  and shops, with no navigation and black-and-white-safe holiday marks.
- **The process:** before building, pick 3–5 references from Awwwards and
  write down what to take from each (type scale, grid, motion), then design
  with the `impeccable` / `frontend-design` skills. A reference is
  inspiration only: no copied layouts or assets.

## 4. Worked examples

**Generator output.** `patro-gen` emits `data/range.json` (all 99 years,
month start dates only, about 10 KB gzipped):

```json
{ "schema": 1, "first_year": 1992, "last_year": 2090, "provisional_from": 2085,
  "month_names": { "ne": ["बैशाख", …, "चैत"], "en": ["Baishakh", …, "Chaitra"] },
  "years": { "2083": [
      { "m": 1, "start_ad": "2026-04-14", "days": 31 },
      { "m": 9, "start_ad": "2026-12-16", "days": 30 },
      { "m": 12, "start_ad": "2027-03-15", "days": 30 } ],
    "2084": [ { "m": 1, "start_ad": "2027-04-14", "days": 31 } ] } }
```

and `data/events/2083.json` (festival years only, about 30 KB each):

```json
{ "schema": 1, "year": 2083,
  "days": { "9-7": { "tithi": "त्रयोदशी" },
            "6-3": { "tithi": "अष्टमी", "festival": "संविधान दिवस (राष्ट्रिय दिवस), …", "holiday": true } } }
```

(The real values above come from np-search's table and seed: 2026-12-22 =
BS 2083-09-07, and 2027-04-14 = BS 2084-01-01.)

**Today, on any client.** Input: device instant `2026-12-22T19:00Z`.
Projected onto +05:45, that is the Nepal day 2026-12-23, so the answer is BS
2083 Poush **8**, not 7. Input `2026-12-22T10:00Z` gives Poush 7, tithi
त्रयोदशी.

**Converter.** Input BS `2084-01-01` gives AD `2027-04-14`, with no
provisional label. Input BS `2086-05-10` gives an AD date **labelled
provisional**. Input BS `2091-01-01` is refused: "outside 1992–2090". Input AD
`1930-01-01` is refused too, never approximated.

**Month with no festival data.** Input BS 2085 Baishakh gives the full grid
and weekdays, with a provisional label and an empty events list. That is not
an error.

**ICS.** `holidays.ics` contains `UID:2082-06-06-holiday@400bc.com`,
`DTSTART;VALUE=DATE:20250922` (Ghatasthapana, a Monday), and the summary text
verbatim. Regenerating the file keeps the UIDs stable, so subscribers never
see duplicate events. Janai Purnima, BS 2082-04-24, fell on a Saturday, so it
is in `festivals.ics` but not in `holidays.ics` (see §3, the holiday flag).

**Shareable link.** A request for `/2083/09/07` returns a pre-rendered page
with "पुस ७, २०८३ · Tuesday 22 December 2026 · त्रयोदशी", plus
`og:title`/`og:description` so a chat preview shows both dates and a
canonical URL. `/en/2083/09/07` is the same page in English. `/2083/09/32`
(Poush has 30 days in 2083) returns 404, never a silent rollover.

**Countdown.** Today is the Nepal day BS 2083-09-07, and the next holiday in
the data is N days away. The `/` page shows "<festival> N दिनमा", computed in
the browser, so it is correct even when served from a cache built yesterday.

## 5. Design decisions

| # | Decision | Why | Cost to reverse |
|---|---|---|---|
| D1 | **The Go module `github.com/binodta/patro`** (go.mod at the repo root) holds `bsdate`, `festivals` and `cmd/patro-gen`. np-search's `patro` month builder was **not** ported: under D2 a client lays out a grid from `start_ad` and `days`, so nothing needs a server-side grid. Port it if that changes | One table and one dataset for every surface (§2), importable by any future product | Medium |
| D2 | Clients read generated lookup data (§3) | Offline and midnight-correct, with no second table | Low |
| D3 | **Web: Astro, static output**, pre-rendered as in §3a, with `hreflang` ne/en. It ships no JS by default; the only script is the today-correction (§3a) | SEO: one URL per page, and it works with JS off. **Next.js was rejected on 2026-12-22 by measurement:** a bare Next 16.5 static page with one heading ships about 137 KB of gzipped JS (not counting the `noModule` polyfill), more than 4× the §3b budget, before any of our code. The owner chose Astro | Low |
| D4 | **App: Expo (React Native) + TypeScript**, sharing `packages/core` with the web | One language for the logic across web and app. Expo is where native widget targets attach | High |
| D5 | **Widgets are native: SwiftUI WidgetKit on iOS, Jetpack Glance on Android.** They read the same `range.json` and events files that the app copies into an App Group (iOS) or app storage (Android) | Neither platform runs JS in a widget, so native is the only option. Each widget stays a small view over the lookup, with no logic of its own | Low |
| D6 | **Static hosting on Cloudflare Pages**, with data files in the same deploy (superseded by `.arch/0005`: the hh-ktm cluster behind Cloudflare, at 400bc.com/calendar) | No server (§2). A CDN covers any realistic load | Low |
| D7 | **Data ships in the app**, plus a daily check for updates (§7) | The app and widgets work from first launch offline. A new festival year arrives without an app release | Low |
| D8 | **BS-path URLs** (`/2082/09/07`), with Nepali at the root (§3a) | Shareable in chats, one SEO page per day, and the brief asked for it | Medium, since URLs are forever |
| D9 | **A daily scheduled rebuild plus client-side correction of today** (§3a) | Keeps a static site correct at Nepal midnight without a server | Low |
| D10 | **A performance budget enforced in CI** (§3b) | Speed is the positioning (§1). An unenforced budget erodes | Low |

D4 is the one expensive choice. The alternative is fully native Swift and
Kotlin apps: the best platform feel, but three UIs to maintain. Expo is
recommended because the app is a simple data viewer. Revisit only if Expo
widget integration blocks Phase 2.

## 6. Where logic lives

```
patro/                         (one repo, a mixed Go + JS monorepo)
├─ go.mod                      module github.com/binodta/patro
├─ bsdate/  festivals/       pure: stdlib only (moved from np-search)
├─ cmd/patro-gen/              the ONLY consumer that writes data
├─ tools/festivals/build.py    moved; extended to keep saait + all years
├─ data/                       GENERATED, committed, drift-checked in CI
│   range.json  events/<y>.json  ics/{holidays,festivals}.ics  golden/days.json
├─ packages/core/              TS: types, DayStore (lookup), numerals, formatting
├─ apps/web/                   Astro, static output
├─ apps/mobile/                Expo app
│   └─ targets/ios-widget/     SwiftUI WidgetKit   android-widget/ (Glance)
└─ .arch/                      decision records (this file)
```

- **The data-access layer is `DayStore`**, in TS and as small Swift and
  Kotlin ports of only the lookup. It is the only code that reads data
  files. It returns domain results: a day, `OutOfRange`, or no events (a
  valid empty result). A corrupt or missing file becomes `DataUnavailable`
  there and never leaks further; the caller falls back to the bundled data.
- **Formatting** (Devanagari or Latin numerals, ne/en names) lives in
  `packages/core`. Month names come from the data, so no client holds a name
  table.
- **The documented compromise:** the Swift and Kotlin widgets each
  re-implement the lookup, about 40 lines each, because they cannot import
  TS. The golden fixture test keeps all three honest. The way back is to
  generate those ports too, if they ever grow.

## 7. External dependencies and scaling

The only runtime dependency is the static CDN.

- **App data update.** On launch, then at most daily, the app fetches
  `manifest.json` (`{version, files:[{path, sha256}]}`) with a 10 s timeout and
  up to 3 retries with jittered backoff, only for idempotent GETs. On failure
  it keeps the current data and says nothing. Applying an update is atomic:
  download every file to a temp folder, verify every sha256, then swap the
  whole set in one rename and notify the widgets. A partial update is never
  visible.
- **Widgets never touch the network.** iOS: a timeline with an entry at each
  Nepal midnight (18:15 UTC) for the next few days. Android: Glance with an
  exact refresh at Nepal midnight, plus a 30-minute periodic update as a
  safety net.
- **ICS subscribers** poll on their own schedule (Google takes about 12–24 h).
  Stable UIDs make regeneration idempotent.
- **Capacity:** every surface is static files behind a CDN. Even at 10× any
  plausible traffic there is no pool, cache or replica to size.
- **Consistency:** eventual, by design. A data release reaches web users on
  deploy, the app within a day, and ICS within a day. Because the data is
  yearly and published ahead, that lag is harmless.
- **Observability:** Cloudflare's own request analytics, plus store crash
  reports. No analytics SDK (§2).
- **Credentials:** the Pages deploy token and the store signing keys live in
  CI secrets only.

## 8. Implementation plan

**Phase 1: the engine moves and the web ships**
- ✅ `bsdate/` and `festivals/` are copied from np-search with their
  attribution headers. `festivals` lost its `ToDomain` (np-search's API
  type). The git history was not carried over, because np-search is
  scrapped.
- ✅ `cmd/patro-gen/` writes `range.json`, `events/*.json`, both `.ics` files
  and `golden/days.json` (every day from 1992 to 2090: AD date → BS date).
- ✅ `.github/workflows/ci.yml` runs `go test`, regenerates the data and fails
  on any diff in `data/`. The TS golden test joins it with `packages/core`.
- ✅ `packages/core/` holds the lookup (`toBS`, `toAD`, `todayBS`,
  `monthInfo`, `eventFor`), with tests against `golden/days.json` on every day.
  The original sketch named the lookup `DayStore`. Built as plain functions over
  the parsed files instead, because there is no state to hold. Original line:
  `packages/core/` holds `DayStore`, `today(nowInstant)` with the +05:45
  projection, and the numeral helpers, mirroring np-search's
  `format.ts:formatBSDate`.
- ✅ **Design first:** pick 3–5 Awwwards references and set the type scale,
  grid, colour and motion tokens (§3c). Recorded in `design/references.md`.
- ✅ `apps/web/` has the brief's four pieces (§1a): the **today homepage** with
  the converter inline, the **month view** (a port of `PatroBoard.tsx`, with
  AD dates added to the cells) and its **print stylesheet**, and the
  **festival list with countdowns**. Also the shareable **day pages**, the
  year page, `/subscribe` (ICS), the sitemap, `hreflang`, and Open Graph
  tags. Built as follows:
  - Old days use the site's `404.html` (and `en/404.html`), whose script
    renders the day from `range.json`. Pages serves the nearest 404 page for
    a missing path. The same script sends `/2082/9` to `/2082/09`, which
    replaces a redirect rule.
  - `public/_headers` sets `max-age=300` on HTML and a year on hashed assets.
- `.github/workflows/deploy.yml` (written; it runs once the Pages project
  and secrets exist) runs the daily 18:16 UTC deploy and the deploy on
  every push. ✅ The byte budget (JS and first-view transfer) is enforced by
  `apps/web/scripts/budget.mjs` in CI and before each deploy. Still to come:
  Lighthouse CI for the timing budget (LCP, CLS), run against the deployed
  site. A local run on 2026-12-22 (Lighthouse 12.8.2, mobile, simulated Slow
  4G, gzip on) scored 100 in all four categories on `/`, `/2083/09`,
  `/en/festivals` and `/2083`. LCP was 1.1, 0.9, 1.4 and 0.9 s, CLS was 0,
  and the pages were 9–18 KB in total. `/festivals` is the closest to the
  budget, because it lists every festival on one page.
- ✅ **Data check before launch, BS 2083:** every row of the Ministry's list
  was checked against the seed. Four days were wrong, so the list became the
  source of holidays (`.arch/0002`). The record is in
  `festivals/holidays/README.md`, not in `data/`, which is generator output
  only. BS 2084 is checked the same way when its list is published.
- Point 400bc.com at the Cloudflare Pages project, replacing whatever
  np-search served there. Add redirects for any np-search URLs that are
  worth keeping, such as `/patro` → `/`, so existing links don't break.

**Festival data back to BS 2075** (done 2026-12-22): Sajilo carries BS
2066–2083. The day-page window (2075–2090) now has tithi and festivals for
2075–2083. The importer checks every day against the engine: each day must
appear once, and the AD day must match. All nine years pass. The ICS feeds
still start at 2082.

**Phase 1b: festival data for BS 2084, due before 2027-04-01** (a separate
track, because BS 2084 starts on 2027-04-14)
- Check upstream Sajilo for 2084. Otherwise write an importer from the
  Panchanga Samiti's published calendar into the same seed format, with the
  source recorded in `THIRD_PARTY_ATTRIBUTIONS.md`.
  - **Status on 2026-12-22:** Sajilo has no 2084. The Samiti called for
    2084 calculations by Ashoj 20, 2083. The 2083 calendar went on sale on
    Falgun 2 (2026-02-16), so the approved 2084 calendar is expected around
    mid-February 2027. That leaves about eight weeks before 2084-01-01.
  - The only 2084 festival dates online are ephemeris-computed panchangs and
    a commercial app. Both are ruled out by §3 (published data only).
  - Next check: early February 2027. Check Sajilo first, then the
    Samiti's publication.
  - `build.py` already refuses data that disagrees with the engine.
  - **Status on 2026-12-29:** still no 2084 festivals anywhere published.
    The Samiti's chair said on 2026-12-22 (nepalkhabar.com,
    radionepalonline.com) that the approved 2084 calendar reaches the market
    by the second week of Magh 2083 (late January 2027), and that festival,
    wedding and bratabandha dates were still being decided. Sajilo stops at
    2083, and Hamro Patro shows no 2084 festivals. The month lengths were
    checked: all twelve 2084 month starts agree in Hamro Patro and in the
    tables of nepali-datetime 1.0.8.5 and nepali-date-converter 3.4.2
    (`bsdate.TestBS2084MonthStarts`). None of the three is the approved
    calendar, so they are checked again when it is out.
  - **Until it is out,** every 2084 page and the app say that the year's
    festivals, tithi and holidays come once the Samiti approves its
    calendar (`noEvents`), and the year and month pages promise only the
    English dates in their search titles. Sundays in 2084 are not red yet
    (`.arch/0016`, Limits).
  - **Reminder:** `.github/workflows/calendar.yml` runs
    `tools/festivals/check-year.mjs` weekly. It fails, so GitHub emails,
    when Sajilo has the next year, when the next year starts within 75
    days with no seed or saait, and within 30 days with no holiday list.
  - **When the data comes** (tried on 2026-12-29 with a stand-in 2084 seed
    built from 2081-2083's tithi: the generator and both sites take a new
    year with no code change; the app's update code takes a new
    `events/<year>.json` by reading the manifest, which was read, not run on
    a phone):
    1. `python3 tools/festivals/build.py <sajilo> 2084`, or, if only the
       Samiti's publication has it, an importer into the same seed and
       saait format. Either way the generator refuses tithi that break the
       lunar run across the year boundary (`nepalsambat`), and
       `festivals/major_test.go` fails on a major festival the new text
       names differently.
    2. Check a sample of days and every saait against a second published
       calendar, add the year to `checked` in `SaaitView.astro` (the
       build fails without it), and re-check `TestBS2084MonthStarts`.
    3. `go run ./cmd/patro-gen`, commit `data/`. The Dashain and Tihar
       countdowns, `/2084/holidays`, the ICS feeds and `/saait` (beside
       the rest of 2083) turn on by themselves; installed apps fetch
       `events/2084.json` on their next daily check (`.arch/0004`).
    4. `python3 -I tools/og/festivals.py <Noto Sans TTFs>` for the festival
       share images.
    5. The Ministry's list, when it comes: `festivals/holidays/2084.json`,
       checked as 2083's was. Until then the holiday page says the list is
       not on file.
    6. The Play listing's "BS 2075 to 2083" (`.arch/0012`).
- Extend `build.py`: keep saait (marriage and bratabandha). Done for BS
  2075–2083 (`.arch/0025`); 2066–2074 can follow if the fallback page gains festival text.

**Phase 2: the app and widgets**
- `apps/mobile/`: Expo app with today, month and converter screens, reusing
  `packages/core`, bundled data and the update flow in §7.
- iOS widget: small (today plus tithi), medium (today plus the next
  holiday), and a lock-screen accessory.
- Android widget: the same set in Glance.
- Store listings.

**Later, each with its trigger**
- An age calculator and a days-between-dates tool: right after Phase 1. Both
  are pure lookups over `range.json`, with no new data.
- Holiday data for KharchaPana: it reads the same static
  `events/<y>.json` files or the ICS feed. A JSON API is built only if those
  don't fit.
- Embeddable web widget (iframe): when a partner asks; np-search's
  `.arch/0010` has the pattern.
- Public JSON API: only if someone needs more than the static files already
  give.
- Personal events: deferred by the owner. It would bring the first backend
  and need its own decision record.

## 9. Success criteria

- [ ] `go test ./...` passes in patro, with np-search's calendar tests
      carried over intact.
- [ ] `https://400bc.com/` serves patro's today page, and
      `https://400bc.com/2083/09/07` serves the day page.
- [ ] The CI drift check fails when `data/` is edited by hand or is stale.
- [ ] The TS, Swift and Kotlin lookups each match `golden/days.json` on all
      ~36k days.
- [ ] At 18:14 and 18:16 UTC, the web, app and both widgets show different BS
      days, the second being the next Nepal day. This holds with the device
      set to UTC, to America/New_York, and to airplane mode.
- [ ] Every BS 2085+ date on every surface carries the provisional label.
- [ ] The web month page renders fully with JS disabled. Holidays are
      announced in text, not only by colour.
- [ ] `holidays.ics` passes an iCalendar validator, imports into Google and
      Apple calendars, and regenerating it creates no duplicate events.
- [ ] An app update with one corrupted file is rejected whole, and the
      previous data stays in use.
- [ ] BS 2084 festival data is live on every surface before 2027-04-14.
- [ ] Lighthouse CI on Slow 4G with a mid-range phone profile: LCP under
      1.5 s, JS on `/` under 30 KB gzipped, CLS under 0.05. A PR that breaks
      the budget fails.
- [ ] `/` served from a deploy built yesterday shows today's Nepal date and
      correct countdowns after load.
- [ ] Pasting `/2083/09/07` into a chat app shows both dates in the preview.
- [ ] Printing `/2083/09` gives one A4 landscape page, with holidays legible
      in black and white.
- [ ] Every public holiday in BS 2083 and 2084 is checked against the
      published list (`festivals/holidays/`). BS 2083 is done; BS 2084 waits
      for its list.

## 10. Verification plan

- **Go:** keep np-search's exhaustive round-trip and anchor tests, and add
  golden tests for each `patro-gen` output.
- **TS:** a golden-fixture test of `DayStore`, Vitest for `today()` at the
  18:15 UTC boundary, and Playwright on the static export (JS on and off).
- **Swift and Kotlin:** a unit test per widget lookup against
  `golden/days.json`, and widget previews at both boundary instants.
- **Manual:** import the ICS into Google and Apple calendars, and test an
  airplane-mode cold start on one iOS and one Android device.

## 11. Open questions

None blocking Phase 1.

Resolved 2026-12-22: the name is **patro**, served at **400bc.com**
(np-search is scrapped); "today" is always the Nepal day; the planning
conversation's brief is merged as §1a; the web design takes inspiration
from Awwwards within the §3b budget.
