# 0025: Wedding and bratabandha saait (/saait)

Status: accepted (Dec 2026). Applies to `tools/festivals/`, `festivals/`,
`cmd/patro-gen/` and `apps/tools`.

## Why

The owner asked for a list of the year's wedding (bibaha) and bratabandha
saait, because readers search for those a lot ("विवाह साइत २०८३", "bibaha
sahit"). `.arch/0001` already planned to keep the saait when the seed was
built.

## Where the days come from

The same source as the festival text: Sajilo's `data/calendar-events/`, which
records the Nepal Panchanga Nirnayak Bikas Samiti's calendars. Each month file
holds one line per kind, such as "७, ८, २२ र ३१ गते", or a line saying the month
has none. Nothing is computed (`.arch/0001` §2).

- `tools/festivals/build.py` reads those lines into
  `festivals/saait/<year>.json` (`{"marriage": {"<month>": [day, ...]},
  "bratabandha": {...}}`). It refuses a line it cannot read whole, a day
  outside the engine's month, and days out of order.
- `festivals/saait.go` embeds the files and checks them again; `patro-gen`
  refuses to run on a bad one and writes `data/saait.json`: per year, each
  kind's days as `[month, day]` in date order. Only the web reads it, at
  build time.
- Before a year's list is published, it is checked day by day against a
  second published list. BS 2083's matched Hamro Patro's saait list
  (hamropatro.com/sahit) on every day, on 2026-12-28. The page names both, and
  the date of the check (`checked` in `SaaitView.astro`).

## The page

`/saait` and `/saait/en`: this year's saait, and the next year's once it is
out (see A new year below). At the top, the next
wedding and next bratabandha day, with a countdown; then every day of the
year by month, with its weekday and AD date, each linking to its day in the
calendar. The months with none are named in a line, from the data. A short
script marks past days and moves the "next" boxes to the reader's own Nepal
day, because the page is built once a day and kept offline (`.arch/0022`).
It stores and sends nothing, so `/privacy` is unchanged. First view: 2.3 KB
of JS, about 13 KB in all (`npm run budget`).

## A new year

BS 2084's saait comes with its calendar, expected by Magh 2083 (late January
2027), when Sajilo or the Samiti's publication has it (`.arch/0001` Phase
1b). Then: run `build.py` for 2084, check the list against a second
published one, add the year to `checked`, regenerate.

A new year's list arrives months before the year starts, while the busiest
wedding month, Falgun, is still ahead. So the page lists this year while any
of its days is ahead, and the next year beside it once that is out
(`shownYears`), both in its title. A year without a `checked` date stops the
build, so no list goes up unchecked.
