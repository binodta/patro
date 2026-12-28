# 0019: Widgets other sites embed

Status: accepted, 2026-12-27

## Context

400bc.com is found by few searches, and few other sites link to it
(`.arch/0006`). Nepali news sites, blogs and shops often show today's date
or the gold price in a sidebar, from whoever offers a box to paste. A free,
fast box of our own puts a link to 400bc.com on each page that shows it.

## Decision

- **Two widgets:** today's Nepali date (`/embed/date`) and today's gold and
  silver price (`/embed/gold`), each also in English (`/embed/<kind>/en`).
  `?theme=light` or `dark` sets the colours; with neither, the visitor's
  system decides.
- **An iframe, not a script.** The host page runs none of our code, and the
  widget cannot read the host page or change its look. The code to paste
  (`apps/tools/src/lib/widgets/widgets.ts`) sandboxes the frame to scripts,
  its own origin (for `/api/gold`) and opening links in a new tab.
- **The credit is a plain link on the host's page**, under the frame:
  "Nepali date by 400bc.com". A link inside a frame is ours, not the host's,
  so it is not a link to us. It is visible, followed, and named only
  400bc.com: Google treats keyword-rich or hidden widget links as link
  schemes, so it carries neither. The page asks sites to keep it.
- **The date widget asks for nothing.** It holds six weeks of days, each
  made at build time over `@patro/core` (`lib/widgets/days.ts`), and shows
  the one that is today in Nepal (+05:45), turning over at Nepal midnight.
  Past its last day it shows a link to the calendar, never a wrong date.
- **The gold widget** holds the rates read at build time and asks the
  cached `/api/gold` only when they are not today's in Nepal.
- **Framing:** nginx sends `frame-ancestors 'self'` and `X-Frame-Options:
  SAMEORIGIN` on every page but `/embed/*`, so only the widgets can be shown
  on other sites (and /widgets can show its own previews).
- **Caching:** `/embed/*` is kept an hour by browsers and used a day longer
  while it is checked again (`stale-while-revalidate`), so a busy host page
  asks this server little. The embeds are `noindex`; `/widgets`, with live
  previews and the code, is the page in the sitemap and in both footers.
- **No tracking.** The widgets set no cookies and count nothing; `/privacy`
  says what a visitor's browser sends when a site shows one.

## Consequences

- A site that shows a widget makes its visitors' browsers ask 400bc.com for
  it. That is one small page an hour per visitor at most, and Cloudflare can
  cache it.
- More widgets (exchange rates, fuel) follow the same pattern: an embed page,
  its size in `widgetSize`, and a card on /widgets.

## Amendment, 2026-12-28: a festival countdown and the holiday list

Two more widgets, for sites that put dates in front of readers: news sites
before Dashain or Tihar, and offices, schools and colleges that post the
year's holidays.

- **`/embed/countdown/<festival>`** counts the days to a major festival's
  main day (Dashain's tika, Tihar's Bhai Tika), one page per festival in
  `festivals.json`. **`/embed/countdown`** alone counts to whichever major
  festival comes next. Each holds the coming main days, made at build time by
  `@patro/core`'s `festivalDays` and `nextFestivalDays`, and counts from today
  in Nepal (+05:45) with plain date arithmetic, so a cached copy stays right.
  When the days it holds have all gone (a year's festival data not out yet),
  it links to the festival's page instead of counting to a wrong day. Its
  credit links to the festival's page on the calendar.
- **`/embed/holidays`** lists the BS year's public holidays: the calendar's
  own `/<year>/holidays` list, from `@patro/core`'s `publicHolidays`, which
  that page now reads too, so the two cannot disagree. It holds this year and
  next year once its data is out, shows the year today is in, greys the days
  gone and scrolls the next one into view. Its credit links to the year's list
  as it stood when the code was copied; that page stays.
- **The calendar's festival pages** lead with a large countdown ("How many
  days until Dashain?"), have their own share image
  (`apps/web/public/festivals/<slug>/og-<lang>.png`, drawn by
  `tools/og/festivals.py`, redrawn when a year's festival data comes in), and
  link to `/widgets?festival=<slug>#countdown`. The holiday list links to
  `/widgets#holidays`. No new script loads on those pages: the countdown is
  `scripts/today.ts`, which they already run.
