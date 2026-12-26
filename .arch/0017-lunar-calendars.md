# 0017: Nepal Sambat and the Tibetan calendar beside each day

Status: accepted, 2026-12-26.

## Context

Readers asked for the Buddhist lunar calendar that Sherpa, Tamang, Gurung and
Himalayan Buddhists keep, and for Nepal Sambat, the Newar calendar that the
government has recognised as a national era and asks to see printed beside BS.
A patro on a Kathmandu wall prints both. Neither has a machine-readable source
that we may use: Hamro Patro shows them, but its data is proprietary and on two
of eleven days we checked it disagrees with its own tithi.

The rule until now was that nothing on the calendar is computed (CLAUDE.md:
tithi and festival text are published data). Both calendars can be had without
breaking it in spirit, and each in its own way.

## Decisions

- **Nepal Sambat is the published tithi renamed** (`nepalsambat/`). Nothing is
  computed from the sky. The generator walks the seed's sunrise tithis in
  order:
  - the fortnight is थ्व after an औंसी and गा after a पूर्णिमा;
  - a lunar month starts the day after an औंसी (amanta, as Newar calendars
    count) and is named by the BS month that starts inside it: the one
    holding BS month X's first day is lunar month X-1. A month holding none
    is the leap month अनला. A month holding two (a lost month, न्हंला) is
    refused, not guessed;
  - the year starts on कछला थ्व पारु and is its AD year less 879.

  A repeated tithi keeps its name on both days and a skipped one is absent,
  as in the patro and on Hamro Patro.
- **The four days a sign entry falls on an औंसी are data:**
  `nepalsambat/sankranti.json` says, for each, whether the entry counts
  before or after the new moon, from the published adhik month it bounds.
  Day counts alone cannot tell. A new such day stops the generator until it
  is added.
- **The tests are the published record:** every named full moon in the
  festival text (स्वाँया, ज्याः, यँया, कतिं, योमरी, मिला, सि, ल्हुति, अनला
  पुन्हि) falls on its month; the leap months of 2018, 2020, 2023 (BS 2080)
  and 2026 (BS 2083) are where the patro and panchangas put them; and eight
  days match Hamro Patro, NS 1147's Mha Puja on 2083-07-24 among them.
- **The Tibetan date is arithmetic, Phugpa version** (`tibetan/`), the
  version Men-Tsee-Khang publishes and most Tibetan Buddhists keep. It is the
  Kalachakra calendar's own integer arithmetic (Svante Janson, *Tibetan
  calendar mathematics*, 2007, arXiv:1401.6285), exact, with no ephemeris
  and no tz database: a mean month, the moon's and sun's equations from
  short fixed tables, and integer rules for leap months and for skipped and
  doubled days. Its tests are Janson's Losar table (1954, 1992, 2000,
  2015-2030), his worked dates, and every day of 2018-2028 following the
  day before.
- **The Tibetan date is labelled "Tibetan (Phugpa)"** and Nepal's Lhosar
  holidays stay as published. In about one year in three (2019, 2024,
  2027) Phugpa Losar is a month before Nepal's Gyalpo Lhosar, which Nepal's
  patros set by the Hindu month (Phalgun shukla pratipada). The owner
  chose to show the almanac's date, labelled, over hiding it or bending it
  to the holiday.
- **The generator writes both, the clients only print them:** on every day of
  `events/<year>.json`, `"ns": {y, m, a?, t}` and `"tibetan": {y, m, d, lm?,
  ld?}`, and `tibetan_years` for each year's element, gender and animal and
  its twelve months' (Janson, appendix E.2: month 11 is the Tiger, odd months
  male, and the Tiger month takes the element after the next year's).
  2026-12-26 is month 11, day 18, an Earth Tiger month of the Fire Horse year
  2153, as a Tibetan almanac app the owner checked prints it. `@patro/core`
  formats them (`nepalSambatLine`, `tibetanLine`, `tibetanNames`). The
  desktop widget prints both, smaller and muted, under the AD date.
- **The app shows one, if the reader chooses:** its hero had too much on one
  screen with both, so under the AD date it has one muted line, a button: the
  chosen calendar's date, or "Other calendars" when none is chosen (the
  default). It opens a sheet with the day in each calendar in full, the
  Tibetan year's and month's names among it, where the reader picks which
  the line shows. The choice is kept in `settings.json` (`/privacy` says so).
- **The web does the same:** a disclosure under the date whose summary is the
  chosen calendar's date or "Other calendars", over a panel that floats (so
  the bottom-aligned hero never moves) and closes on a choice, Escape or a
  click elsewhere. The choice is in localStorage (`patro-calendar`) and on
  `<html data-calendar>` before the first paint, as the theme is. Without
  JavaScript the panel still opens on both calendars. A day without the data
  has no chooser.

## Costs and limits

- Each year's events file grows from about 5.2 KB to 8.2 KB gzipped; the
  app downloads it at most once a day (`.arch/0004`), and the web's home
  page fetches it only to correct a stale hero.
- Nepal Sambat exists only where the festival seed has tithis (BS 2075-2083
  now). The days before the window's first Kachhalā take their year from it.
- On a day where Mha Puja is kept in the evening of a sunrise औंसी (BS 2076,
  2077), the day is still the old year's कौलागा आमाइ: the label follows the
  sunrise tithi, as every other day does.
- The Drukpa (Bhutanese) and Tsurphu versions are not shown. Janson gives
  their constants should readers ask.
- The Android widget does not show either date.
