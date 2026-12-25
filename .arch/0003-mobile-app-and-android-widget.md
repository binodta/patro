# 0003: The Expo app and the Android widget

Status: accepted, 2026-12-22. Builds `.arch/0001` Phase 2 (D4, D5, D7) for
Android. The iOS widget waits for a Mac.

## What this is NOT

- **Not a second implementation of the calendar.** The app reads
  `@patro/core`. The widget's Kotlin is a port of only the lookup, and it is
  tested against `data/golden/days.json` like the TS.
- **Not online-first.** The data ships inside the app and the widget. A
  newer set is downloaded at most daily, and the bundled one is the fallback
  (`.arch/0004`).
- **Not Expo Router or EAS.** The scaffold suggests both. Three screens do
  not need a router, and builds run locally with `expo run:android`.

## Decisions

**Shared strings and lists live in `packages/core`.** The ne/en dictionary,
`holidayNote`, `dayView` and `upcomingFestivals` moved there from the web.
The app needed the same words and the same walk, so the alternative was a
copy. The web's pages are byte-identical after the move.

**The app is three tabs: today, festivals and convert.** "Today" is the web
homepage: the day large, the month board and the next festivals. Tapping a
day shows it in the hero, and "back to today" returns. The live Nepal day
comes from `nepalDay` plus a timer at `nextNepalMidnight`, and is rechecked
whenever the app returns to the foreground.

**Data is bundled by a generated module.** `scripts/bundle-data.mjs` writes
`src/generated/data.ts` (gitignored), which requires `data/range.json` and
each `events/<year>.json`, so Metro bundles them. That is about 320 KB of
JSON.

**The display font is one merged TTF.** Android loads neither woff2 nor
`unicode-range`, so `tools/fonts/subset.sh` merges the Devanagari and Latin
subsets into `PatroDisplay.ttf` (9.3 KB).

**The widget is native Glance, wired in by a config plugin.**
`plugins/withPatroWidget.js` copies `targets/android-widget/` into the
generated `android/` at every prebuild:
- **Code and assets:** the Kotlin sources, the unit test, the widget
  resources, and the data and font, into `assets/patro`.
- **Build setup:** Glance 1.2.0, and the Compose compiler plugin pinned to
  React Native's own Kotlin version, read from its `libs.versions.toml`.
- **Manifest:** the receiver and its permissions.

`android/` stays generated and gitignored.

**The widget refreshes at Nepal midnight without the network.** An alarm is
set for 18:15:01 UTC. It is exact up to Android 12L. From Android 13 it is
inexact and may run late, because Google Play does not allow this app
`USE_EXACT_ALARM` (`.arch/0012`). A time change, a time-zone change, a reboot
and an app update also redraw it, and `updatePeriodMillis` of 30 minutes is
the safety net.

**What the widget shows:**
- **Small:** the month and year, the day numeral, the weekday, the tithi and
  the AD date (`.arch/0015`).
- **Wide:** the next public holiday as well, with its countdown.
- **Strip,** when it is one row high: the numeral, the month (with the AD
  day and month where there is width, `.arch/0015`) over the weekday
  and tithi, and the next holiday over its countdown, on one line. A narrow
  one drops the tithi, then the holiday and the year; a very low one keeps only
  the first line.

The phone's widget list has three entries (2x2, 4x1 and 4x2), each with its own
receiver, because Android starts a widget at one size per receiver. They share
one `PatroWidget`, whose layout depends only on its size, so resizing any of
them gives the others. Only `PatroWidgetReceiver` hears the midnight alarm and
the system's broadcasts, and it redraws them all.

The numeral is Eczar ExtraBold, drawn to a white bitmap and tinted through a
day/night `ColorProvider`, so it follows dark mode like the text does. The
widget follows the app's language, which the app keeps on the device
(`.arch/0004`).

**Permissions.** The app blocks four permissions it never uses: storage
read and write, drawing over other apps, and vibrate.

## The holiday rule in Kotlin

The widget's "next public holiday" applies `.arch/0002`'s rule: `holiday`,
with festival text, and a Saturday counts only when the year's list is
official. That is three lines in Kotlin, mirroring `holidayNote`. If it
grows, the generator should emit the list instead (`.arch/0001` D2, the way
back).

## Verification

- `npm test --workspace @patro/core`: the shared lookup, strings and
  upcoming list.
- `./gradlew :app:testDebugUnitTest` in `apps/mobile/android` (after
  `npx expo prebuild`) runs `PatroCalendarTest`:
  - every golden day;
  - the 18:15 UTC turnover;
  - Saturday official holidays.
- On a phone: `npm run android --workspace @patro/mobile`, then add the
  widget from the home screen's widget list.
