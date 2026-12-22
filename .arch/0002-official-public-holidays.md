# 0002: Public holidays come from the government's list

Status: accepted, 2026-12-22. Amends `.arch/0001` §3 (the holiday flag) and
the §8 data check.

## Problem

The festival seed (from Sajilo) has a `holiday` flag. When it was checked
against the Ministry of Home Affairs' list for BS 2083, it was wrong in two
ways:

1. **It is a red-day flag.** It is set on every Saturday, so a Saturday
   public holiday (Constitution Day, Maha Shivaratri in 2083) cannot be told
   from a Saturday festival. `holidays.ics` had to leave every Saturday out.
2. **It disagrees with the list** on four BS 2083 days:
   - **Prithvi Jayanti** (9-27): a national holiday, not flagged.
   - **Bakra Eid** (2-14): missing entirely; it was declared later.
   - **Gen-Z Martyrs' Day** (5-23): declared later, not flagged.
   - **International Women's Day** (11-24): flagged for everyone, though it
     is a holiday for women employees only.

   The seed also has no notion of partial holidays: those for the valley,
   for women, for a community, for some districts, for schools, or for
   people with disabilities.

A Nepali calendar that is wrong about days off fails at its main job.

## What this is NOT

- Not a rewrite of festival text: the seed's text stays verbatim. The list
  adds a name only where the seed has none (Bakra Eid), and only ahead of it.
- Not a holiday rules engine: there is no computing of Eid or of "Saturday
  rules". Every date is written down from a published notice.
- Not a change for years without a list: those keep the seed's flag, and the
  old rule of leaving Saturdays out of `holidays.ics`.

## Decision

- Add `festivals/holidays/<year>.json`: each listed day with its scope,
  `national` or one partial scope, and the notice it came from. Days
  declared later carry an `added` note with where they were reported. The
  format and what was left out are in `festivals/holidays/README.md`.
- The `festivals` package merges it at load. In a year with a list:
  - `Day.Holiday` is exactly the national days, Saturdays included.
  - `Day.Scope` carries a partial holiday's scope.

  `HasOfficialHolidays(year)` says which rule applies. The rule stays in one
  Go package (`.arch/0001` D2), and clients only read the result.
- `events/<year>.json` gains `official_holidays` and `holiday_scope`. Both
  are additive, so the schema number is unchanged.
- `holidays.ics` includes Saturday national holidays in official years.
- The web shows "सार्वजनिक बिदा" on a national holiday, even on a Saturday in
  an official year. It names the scope on a partial holiday, which is not
  red.

## Worked examples

| BS 2083 day | Seed flag | Now |
|---|---|---|
| 9-27 Prithvi Jayanti (Monday) | none | red, in `holidays.ics` |
| 6-3 Constitution Day (Saturday) | red day | red, in `holidays.ics` |
| 1-5 Machhindranath Rath (Saturday) | red day | red (Saturday), not in `holidays.ics` |
| 11-24 Women's Day | holiday | not red, "महिलाका लागि मात्र बिदा" |
| 2-14 | प्रदोषव्रत | "बकर ईद, प्रदोषव्रत", red |

## Consequences

- Each year needs its list transcribed when the Ministry publishes it,
  around Falgun of the year before. For BS 2084 that is due by 2027-03.
  Phase 1b (`.arch/0001` §8) gains this step.
- A holiday the Cabinet declares mid-year, such as an Eid or a new national
  day, is a one-line edit to the year's file, then a regeneration and a
  deploy.
- Eid al-Fitr 2083 is still undeclared (expected about March 2027).
  `README.md` lists it with the other undated rows.
