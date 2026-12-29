# Third-party attributions

Parts of this repository are derived from other people's work. This file records
what, and under which license. Everything here is permissively licensed and
compatible with the MIT project license.

## Bikram Sambat calendar (`bsdate/`, `festivals/`)

- **Algorithm and month-length table** — ported from
  [adarshaacharya/sajilo](https://github.com/adarshaacharya/sajilo),
  `crates/sajilo-core/src/calendar/bikram_sambat.rs` and
  `src/numerals.rs`.
  MIT License, Copyright (c) 2026 Adarsha Acharya.
  Sajilo's own header records that its table was copied mechanically from
  `BikramSambatCalendar.swift` and checked month by month against a published
  Nepali calendar through BS 2084.

- **Festival/tithi data** (`festivals/seed/`) — reduced by
  `tools/festivals/build.py` from Sajilo's `data/calendar-events/` (same MIT
  license and copyright). Sajilo's `THIRD_PARTY_ATTRIBUTIONS.md` records that
  its calendar data comes from the Nepal Panchanga Nirnayak Samiti calendars.
  The wedding and bratabandha saait (`festivals/saait/`) come from the same
  files (`.arch/0025`).

- **Calendar data provenance** — Bikram Sambat month lengths and festival dates
  are set and published by the Nepal Panchanga Nirnayak Samiti; they are facts,
  not copyrightable expression.
  BS 2084's month lengths were cross-checked on 2026-12-29, before the Samiti's
  approved 2084 calendar was out, against Hamro Patro's month pages and the
  month-length tables of `nepali-datetime` (PyPI, MIT) and
  `nepali-date-converter` (npm). They were read for checking only; nothing was
  copied from them.

### Not used, and why

- `github.com/opensource-nepal/go-nepali` and
  `github.com/sandeepdhakal/go-nepali-date` are both **GPL-3.0**; linking either
  would relicense this project. They were read for reference only.
- The MIT [`sonill/nepali-dates`](https://github.com/sonill/nepali-dates)
  dataset was cross-checked and is **off by one day for BS 2081-2083** against
  the published calendar (e.g. it gives BS 2082 Jestha 1 = 2025-05-14; the
  published value is 2025-05-15). It is deliberately not the data source here.

The engine and data were developed first in np-search (same author, MIT), which
is discontinued; they moved here unchanged.

## Public holiday lists

`festivals/holidays/<year>.json` records the public holidays in the Government
of Nepal's yearly notice (Ministry of Home Affairs, published in the Nepal
Gazette), plus holidays the Cabinet declared later. These are public facts,
not copied text. Each file and `festivals/holidays/README.md` give the source.

## Display font

The hero numeral and the पात्रो wordmark use a subset of **Eczar ExtraBold**,
Copyright 2014 The Eczar Project Authors (https://github.com/rosettatype/eczar),
under the SIL Open Font License 1.1. `tools/fonts/subset.sh` builds the subsets
from `@fontsource/eczar`. The license ships beside the font files as
`apps/web/public/fonts/OFL-eczar.txt` and `apps/mobile/assets/fonts/OFL-eczar.txt`.

## PDF libraries (400bc.com/pdf-form)

The PDF form filler bundles **pdf.js** (`pdfjs-dist`), Copyright Mozilla and
the pdf.js contributors, under the Apache License 2.0
(https://github.com/mozilla/pdf.js), and **pdf-lib**, Copyright 2019 Andrew
Dillon, under the MIT License (https://github.com/Hopding/pdf-lib). Both are
loaded only on that page, when a PDF is opened.

## QR codes (400bc.com/clipper)

The pairing QR code is drawn by **qrcode-generator**, Copyright (c) 2009
Kazuhiko Arase, under the MIT License
(https://github.com/kazuhikoarase/qrcode-generator). It is loaded only when
the reader asks for the QR code. The pairing service it connects through,
PeerJS's public server (0.peerjs.com), is used over its WebSocket protocol;
no PeerJS code is bundled (`.arch/0020`).

## Kundali (400bc.com/kundali)

- **Astronomy Engine**, Copyright (c) 2019-2023 Don Cross, MIT License
  (https://github.com/cosinekitty/astronomy), gives the planets, the lagna's
  sidereal time and the sunrise. It is loaded only on that page, when the
  form is first used.
- **District headquarters' coordinates** (`places.json`) are from GeoNames
  (https://www.geonames.org), CC BY 4.0, rounded to three decimals.
- The Surya Siddhanta's constants are from Ebenezer Burgess's translation
  (1860), in the public domain.
- `jpl.json` holds positions from NASA/JPL's Horizons system, for the tests.

## Preeti keyboard layout

`apps/tools/src/lib/unicode/preeti.ts` is our own converter. Only the Preeti
font's key layout, a fact of the font, was checked against public charts.
