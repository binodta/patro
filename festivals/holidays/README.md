# Official public holidays

One file per BS year, from the Ministry of Home Affairs' published list. When a
year has a file here, it decides which days are public holidays, and the
seed's `holiday` flag is ignored for that year (`.arch/0002`). The seed flag
is set on every Saturday and was wrong on four BS 2083 days, so it is only a
fallback for years with no list yet.

Each day is keyed `"<month>-<day>"`:

- `scope`: `national` (a day off for everyone), or who else the day is off
  for. The options are `valley` (Kathmandu Valley only), `women`,
  `community` (a named community, such as Newars for Gai Jatra), `region`
  (named districts, such as Holi in the hills and then the Terai),
  `education` (schools and colleges), and `disability` (people with
  disabilities). Only `national` days are red, and only they go into
  `holidays.ics`.
- `name`: given only when the seed's festival text does not name the holiday.
  It is appended to that text.
- `added`: a holiday declared after the list, with where it was reported.

The generator refuses a file it cannot read whole: a missing bracket, an
unknown scope or field, a day the month does not have, a day listed twice, or
a holiday with no name anywhere. It says which, and writes nothing.

Ranges in the notice (Dashain 6-31 to 7-6, Tihar 7-22 to 7-26) are written
out day by day.

## BS 2083: what is not here, and why

- **Eid al-Fitr** (national): the notice leaves its date to be fixed by the
  moon. It is expected around March 2027. Add it here when it is declared.
- **Bhoto Jatra** (valley), **Guru Nanak Jayanti** (Sikhs), **Muhammad
  Jayanti** (Muslims) and **Saruwa Pawani** (five eastern districts): the
  notice gives no date, and no official date for 2083 was found. All are
  partial holidays, so a missing one never wrongly turns a day red.
- **Saturdays** are not listed by the notice ("excluding Saturdays"), but a
  national holiday that falls on one is still in the file, such as
  Constitution Day on 6-3.

## How it was checked (2026-12-22)

Every row of the notice was compared with `festivals/seed/2083.json`. The
seed differed on Prithvi Jayanti (9-27, a national holiday the seed did not
flag), Bakra Eid (2-14, missing) and Gen-Z Martyrs' Day (5-23, not flagged).
`festivals_test.go` pins those days.

Checked again on 2026-12-23 against the Gazette itself (vol. 75, no. 67, part
5, on daorasuwa.moha.gov.np): every dated row matches but one. Women's Day
(11-24) is under 6.1, holidays for everyone nationwide. The law firm's
reproduction read before had it as women only.

## Sundays

A second notice (Gazette vol. 75, extra issue 47, part 5, 2082-12-22) gives
government offices, public bodies and schools both Saturday and Sunday off
from 2082-12-23. `weekly.json` records it, and the generator sets `day_off`
on every Sunday from then on: printed red on every surface, with "Government
offices and schools closed" in words, like a Saturday. A Sunday off is not a
public holiday, so it is in no holiday list, in neither ICS feed, and never
the widget's "next holiday" (`.arch/0016`). Private workplaces and some
local governments still open on Sundays; the holidays page says so.

Until Sunday 2082-12-29, the first one off, Sundays are not red. A rule that
ends gets an `until` date; the two-day weekend of 2079-2080 is not recorded
yet.
