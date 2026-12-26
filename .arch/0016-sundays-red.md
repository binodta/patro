# 0016: Sundays printed red from 2082-12-23

Status: accepted, 2026-12-26. Replaces the call in `festivals/holidays/README.md`
that a Sunday is not red.

## Context

A Gazette notice (vol. 75, extra issue 47, part 5, 2082-12-22) closes
government offices, public bodies and schools on Sundays as well as Saturdays
from 2082-12-23 (2026-04-06). Reports of 2026-12-24 say it is still in force.
Private workplaces and some local governments still open on Sundays.

We first kept Sundays black, because red meant a day off for everyone. The
owner decided that readers see the two-day weekend as the weekend, and expect
a patro to print it red.

## Decisions

- **The rule is data, with its source:** `festivals/holidays/weekly.json`,
  each entry a weekday, a `from` BS date, an optional `until`, who it is for
  and its source. The generator refuses an entry it cannot read whole.
- **The generator marks the days:** `"day_off": true` in `events/<year>.json`
  on each Sunday the rule covers. Clients hold no date rule (CLAUDE.md).
- **One question, everywhere:** `isRedDay` in `@patro/core` (holiday,
  Saturday or day off) for the web, the app and the desktop widget; the
  Android widget reads `day_off` itself.
- **Column heads follow:** `redWeekdays` heads a weekday red where every one
  of its days that month is off (Sunday from Baishakh 2083; not Chaitra 2082,
  whose first Sundays were working days), on every grid.
- **Red is never colour alone:** a Sunday off says "Government offices and
  schools closed" (`holidayNote`), as a holiday says its name.
- **Not a public holiday:** a day off is in no holiday list, ICS feed or
  "next holiday", and `holiday` stays false on it.

## Limits

- Days outside the festival data (BS 2084 until its seed is added) have no
  `events` entry, so their Sundays are not red yet, as their holidays are not.
- The 2079-2080 two-day weekend is not recorded; it needs its dates and
  source as an entry with `until`.
