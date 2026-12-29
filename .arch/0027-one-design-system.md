# 0027: One design system for both sites, and every page in one request

Status: proposed, 2026-12-29. Built; checked by build, typecheck, tests and
the byte budget. Not yet looked at in a real browser (no Chromium in this
workspace).

## Why

The owner asked for the cleanest, most minimal and clearest design, and
ultra fast. An audit of every page type (the calendar's today, month, day,
year, festival, converter and age pages; the home page; every tool; Loksewa)
found the look already quiet after 0023, and the pages already light (9 to
27 KB gzipped for a first view), but:

- **Three copies of the palette**: the calendar's `global.css`, the tools'
  `Base.astro` and the home page each held its own light and dark colours,
  kept in step by hand, and already apart (the home page had `--line`, the
  tools `--field` and `--accent`, the calendar neither).
- **No shared scale**: about 40 different text sizes (0.7rem to 1.6rem in
  steps of 0.05) and 17 different corner radii (6, 8, 9, 10, 12, 14, 16 px,
  0.5 to 1.2rem) across the pages.
- **Small text below 12 px**: festival and tithi lines in the month grid at
  0.7rem (11.2 px).
- **Three widths of page gutter** and three header heights.
- **Two footers**: the calendar's ten links in one row and a ♥ glyph; the
  tools' links with an SVG heart; the home page a third list. The links to
  About and the Android app were on some pages and not others.
- **Two focus rings**: 3 px on the calendar, 2 px on the tools.
- **Render-blocking stylesheets**: the calendar's today page waited on three
  CSS files after its HTML, its day pages on three, Loksewa exams on two,
  every other page on one. Each is a round trip before anything paints.

## Decision

- **`design/tokens.css`** is the one place for colour (light and dark),
  type scale, space, corners, widths and the tap size, and the shared base
  rules (box sizing, links, focus ring, selection, `[hidden]`). Both sites'
  layouts and the home page import it. `design/system.md` says how to use it.
- **Text scale**: 13, 14, 16, 18, 20, 24 px, and the title's clamp. Every
  rem size in a page maps onto it; nothing is under 13 px. The calendar's
  display sizes (`--step-2`, `--step-3`, the numeral) stay its own.
- **Corners**: 8 px (small controls), 12 px (a panel, a field), pill.
- **Secondary text** is a little darker (#5f5e6e, 6.1:1 on the paper, from
  5.1:1), for small Devanagari in system fonts.
- **One footer**: the page's own links in ink, then `design/SiteLinks.astro`,
  the same quiet row everywhere: all tools, widgets, About, Privacy, the
  Android app, and the tip jar.
- **Every stylesheet is inlined** (`build.inlineStylesheets: "always"` in
  both Astro configs), except on the calendar's year, month and day pages.
  A page paints from its HTML alone; the bytes before first paint stay the
  same or fall (each page's CSS is 1 to 3 KB gzipped).
- **The year, month and day pages share one file** per kind instead
  (`apps/web/scripts/after-build.mjs`): three files in all, in place of three
  per page before. Inlined, the 14,000 of them each carried about 16 KB of
  CSS: the build grew from 532 to 728 MB and each deploy by about 80 MB,
  which the owner didn't want. Now the calendar build is 523 MB and the
  whole build compresses to 79 MB (77 MB before). Those pages wait for one
  small file, which the browser keeps after the first.

## Not changed

Words, URLs, data, scripts and structured data. The embeds (`/embed/*`) keep
their own small styles, since other sites frame them. The display face, the
numeral and the month grid's layout.
