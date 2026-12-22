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
flag), Bakra Eid (2-14, missing), Gen-Z Martyrs' Day (5-23, not flagged) and
International Women's Day (11-24, flagged for everyone though it is for women
employees only). `festivals_test.go` pins those four days.
