# 0011: Kundali (जन्मकुण्डली), worked out on the reader's phone

Status: **Phase 1 launched as a trial version** (2026-12-23). The owner has
no real chinas to compare, and chose to launch it marked as a trial rather
than wait for a jyotishi. The notice stands over the form and over every
result, and stays until a jyotishi has answered the open questions below.

It amends `.arch/0001` §2 ("does NOT compute the panchanga") and
CLAUDE.md's "Nothing is computed from an ephemeris", for this one tool.

## Goal

A reader enters a birth date (BS or AD), time and district, and sees their
lagna, rashi, nakshatra and pada, the rashi and navamsa charts, and their
Vimshottari dasha dates, in Nepali or English. The page says which method was
used, and warns when a few minutes would change the answer.

## What this is NOT

- **Not predictions.** No rashifal, remedies, gemstones, or good and bad
  marks. It reports positions and dates.
- **Not a change to the calendar.** The calendar's tithis and festivals stay
  published data. Nothing computed here feeds `data/`, the app or a feed.
- **Not a server.** Birth details are never sent, never put in the address,
  and not saved.
- **Not marriage matching** (गुण मिलान), a printable china, or births abroad:
  later phases.
- **Not a replacement for a jyotishi**, and the page says so in one line.

## What the research found

### Nepal's almanac uses two methods

Nepal Panchanga Nirnayak Bikas Samiti approves every patro. Its chair said on
2083-05-26 that the almanac part (पञ्चाङ्गखण्ड) follows the Surya Siddhanta
(सौरोक्त) and the other planets follow Ketaki (केतकीय), and the report says
2083's patro was approved the same way (RSS, in
[Onlinekhabar](https://www.onlinekhabar.com/2026/09/2015441/calendar-decision-development-committee-calls-on-those-who-want-to-publish-calendars)).
For 2082 it had asked for the Surya Siddhanta throughout
([notice](https://nepalpanchanga.com/notice/publication/16)).

Ketaki is V. B. Ketkar's method, built on modern astronomy.

### Our own published tithis agree

The tithi at Kathmandu's sunrise was computed for the 3,287 days of BS
2075–2083 and compared with `data/events/`:

| Method | Days that match |
|---|---|
| Surya Siddhanta | 3,233 (98.4%) |
| Modern astronomy | 3,000 (91.3%) |

Of the 54 days that differ, 28 are in BS 2077 alone, whose published tithis
run a day out for stretches. Of the other 26, 24 have their sunrise within
about 15 minutes of a change of tithi, where the two almanacs' sunrises
decide it. One of the last two, 2083-4-8, is wrong in our data: it repeats नवमी where
Hamro Patro has दशमी, as computed. The other is 2075-3-30.

### How far apart the methods are

Random births, 1950–2026, with Lahiri as the modern zodiac:

| | Same rashi | Median gap | | Same rashi | Median gap |
|---|---|---|---|---|---|
| Sun | 99.0% | 0.26° | Jupiter | 85.7% | 4.38° |
| Moon | 96.5% | 0.93° | Venus | 85.6% | 3.04° |
| Mars | 94.8% | 1.21° | Saturn | 78.4% | 5.97° |
| Mercury | 93.5% | 1.55° | Rahu | 87.1% | 3.85° |

For the Moon, the nakshatra agrees in 91.9% of births and the pada in 66.0%.
The planets' Surya Siddhanta figures come from a prototype whose constants
have not been checked against the text. D1 does not need them.

### Nepal's clock

From the tz database: +05:41:16 until the end of 1919, +05:30 until the end
of 1985, and +05:45 since. The table starts at BS 1992 (1935), so only the
last two are needed.

## Decisions

**D1. Follow the committee's split.** The Sun and Moon by the Surya
Siddhanta; Mars, Mercury, Jupiter, Venus, Saturn, Rahu and Ketu by modern
astronomy with the Lahiri (Chitra-paksha) ayanamsa. This replaces the
"traditional as default" first proposed to the owner, which would have used
the older method for the planets as well. Two assumptions are in it: that
modern positions with Lahiri stand in for Ketaki closely enough, and that a
china's Moon follows the almanac part.

**D2. Show the disagreement.** Where all-modern astronomy, which many apps
use, gives another rashi, nakshatra, pada or first dasha, one line says so:
"Many apps show …". There is no settings panel of ayanamsas.

**D3. Warn near a boundary.** The chart is worked out again 5 minutes earlier
and later. Anything that changes is named: "If the birth was 4 minutes
earlier, the lagna is Karka". The lagna moves about 1° every 4 minutes, and
birth times are often rounded.

**D4. The lagna** is the rising point of the ecliptic at the birth place, less
the Lahiri ayanamsa. Houses are whole signs from it. The Surya Siddhanta's own
54″ a year would move it by 1.35°, and change the sign in about 1 birth in 22.

**D5. Dasha.** 120 years from the Moon's nakshatra, in years of 365.25636
days, shown in BS, marked provisional from 2085. Past the BS table's end
(2090) dates are shown in AD.

**D6. Libraries.** The Surya Siddhanta's Sun and Moon are a page of
arithmetic. The planets come from Astronomy Engine 2.1.19 (MIT; about 47 KB
gzipped whole), fetched when the form is first used, as `/pdf-form` does. The
first view stays inside the 30 KB budget. Swiss Ephemeris is ruled out: AGPL,
or a paid licence.

**D7. Places** are Nepal's 77 district headquarters, with coordinates from a
source whose licence allows it, credited in `THIRD_PARTY_ATTRIBUTIONS.md`.
A place 25 km off moves the lagna by about a quarter of a degree.

**D8. BS dates** go through `@patro/core` and `range.json`, as everywhere. An
AD birth date before 1935-04-13 is refused with a reason.

**D9. The day changes at sunrise** in a china. For a birth between midnight
and sunrise the page gives the civil weekday and the traditional one.

## Worked examples (Kathmandu)

| | BS 2055-05-10, 07:30 | BS 2040-03-15, 14:20 |
|---|---|---|
| Clock | +05:45 | **+05:30** |
| UTC | 1998-08-26 01:45 | 1983-06-29 08:50 |
| Lagna | Kanya 2.33° | Tula 15.62° (at +05:45, wrongly, 12.37°) |
| Moon | Kanya 24.30° | Makar 28.70° |
| Nakshatra | Chitra, pada 1 | Dhanishtha, pada 2 |
| First dasha | Mars, to 2005-02-21 | Mars, to 1987-09-03 |
| All-modern dasha | Mars, to 2005-07-29 | Mars, to 1988-04-25 |

In the first, the lagna is 2.33° into its sign, about 10 minutes from the
boundary, so D3 stays quiet at 5 minutes. These become test cases only once
a jyotishi has confirmed them.

## Where it lives

| Where | What |
|---|---|
| `apps/tools/src/lib/kundali/surya.ts` | Surya Siddhanta Sun and Moon |
| `…/sky.ts` | Planets, node, lagna and sunrise, over Astronomy Engine |
| `…/chart.ts` | The kundali: signs, nakshatra, navamsa, dasha, D2 and D3 |
| `…/clock.ts`, `…/places.json` | Nepal's offset; the districts (`tools/kundali/places.py`) |
| `…/words.ts`, `…/diamond.ts` | Names in both languages; the chart in SVG |
| `apps/tools/src/views/kundali/` | The form, and the result it loads on first use |

**Phase 1:** the goal above, for births in Nepal from BS 1992.
**Phase 2:** gun milan, a printable china.
**Phase 3:** births abroad, which need each country's clock history.

## Success criteria

- [x] The Surya Siddhanta tithi matches at least 98% of the published days
      (98.4%; a test over `data/events/`), and the misses are looked into.
      The text's own worked examples are tests too.
- [x] The planets are within 1′ of JPL Horizons on 31 dates, 1935 to 2033
      (11″ at most).
- [x] The lagna and ayanamsa match Swiss Ephemeris for 20 births (lagna
      within 1″). It was used to make the reference numbers only; none of it
      is in the repo.
- [x] Births on both sides of 1986-01-01 use the right clock.
- [x] No request carries birth details, the address stays unchanged and
      nothing is stored: checked in a browser on 2026-12-23. The fields have
      no `name`, so a form sent without script is empty too.
- [x] Page script 3.9 KB before the form is used (budget 30).
- [ ] **A jyotishi has checked it**: about 10 births, made up or real, at
      least 3 from before 1986, worked out their own way. Lagna, rashi,
      nakshatra and dasha agree, or each difference is explained. The trial
      notice goes only then. No real person's birth details go in the repo.

## Open questions for the jyotishi

1. Does a china made in Nepal take the Moon, and so the dasha, from the Surya
   Siddhanta (D1)?
2. Which ayanamsa for the lagna (D4)?
3. Rahu: mean or true, and by which method?
4. The dasha year: 365.25636 days, or another (D5)?
5. Is the diamond with the lagna in the top middle house the usual chart?

## The way back

The tool is one folder, one library and one entry in `tools.ts`. If the
answers do not settle, it is taken down, and nothing else has changed.
