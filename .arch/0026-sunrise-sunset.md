# 0026: Sunrise and sunset

Status: accepted (Dec 2026). Applies to `packages/core`, `apps/web`,
`apps/mobile` and the Android widget.

## Why

The owner asked for each day's sunrise and sunset, for the reader's city:
people check them for puja and for fasts. A printed patro gives them for
Kathmandu.

## What is computed, and why that is allowed here

Tithi and festivals are published data, passed through verbatim
(`.arch/0001` §2). Sunrise and sunset are not published per city for every
day, and they are plain geometry, so they are worked out on the device, like
the kundali (`.arch/0011`), and feed nothing else.

- `packages/core/src/sun.ts`: the NOAA "general solar position" formulas,
  the Sun's centre 0.833° below the horizon (refraction and its half-width),
  each event worked out twice so the Sun is taken at the event's own time.
  The result is minutes after Nepal midnight (+05:45, as everywhere here).
  It imports nothing, so the web can load it on its own.
- `CITIES` in the same file: 18 main towns, Kathmandu first and the default.
  No location permission, no API.
- Tested against `packages/core/fixtures/sun.json`: astronomy-engine's full
  ephemeris (the kundali's library, used only to write the fixture, by
  `packages/core/scripts/sun-golden.mjs`) for Kathmandu, Biratnagar and
  Dhangadhi, every third day of 2026-2028. Every value is within 2 minutes;
  most within 1. On 2026-12-28 it gives Kathmandu 6:53 AM and 5:17 PM, as
  sunrise-sunset.org does.
- `SunTimes.kt` is the widget's copy, held to the same fixture by
  `SunTimesTest` (in `widget-test` and in the app's own build).

## Where it shows

- **Web day pages and the home page** (`DayHero.astro`): one line under the
  tithi, built with Kathmandu's times, and the city as an inline menu. The
  script that works out another city (`src/scripts/sun.ts`, 3.4 KB) loads
  only once a city is kept (localStorage `patro-city`) or picked; for
  everyone else the page only gains a 1 KB loader. When a cached home page
  is from another day, `today.ts` redraws it for today. `/privacy` names the
  stored city.
- **App** (`SunTimes.tsx`): the same line under the hero's facts, a button
  that opens the city list. The pick is kept in `settings.json` as
  `"sun": {"city", "lat", "lon"}`, so the widget needs no list of its own,
  and the widget is told to redraw.
- **Widget**: the wide (4x2) widget's last line, "☀ 6:53–5:17", worked out
  when the widget draws (on its IO thread, with the rest of the snapshot).
  Where the widget is at least 150 dp tall, the next holiday's date stays
  above it. The 2x2 and one-row widgets have no room for it.

## Cost (`npm run budget`, before → after)

Measured on 2026-12-28 against main at 91cc8a3, gzipped:

- Home page: JS 8.9 → 10.4 KB, first view 25.0 → 27.0 KB.
- A day page: JS 0 → 1.4 KB (the loader and the bundler's preload helper,
  one file shared by every day page), first view 14.1 → 16.0 KB.
- The festival pages share the helper: JS 7.8 → 8.8 KB, first view
  18.5 → 19.6 KB.
