# 0029: A chosen language stays until the reader changes it

Status: proposed, 2026-12-29. Applies to `apps/web`, `apps/tools` and
`design/`. Checked by `apps/tools/src/lib/lang.test.ts`; not yet looked at in
a real browser or on a phone from this workspace.

## Why

The owner asked that the language a reader picks is kept on the calendar,
as the theme is (`.arch/0028`). Each page has a Nepali and an English URL
(`/calendar`, `/calendar/en`), and nothing remembered which the reader
wanted: the installed app's start page, a typed `400bc.com/calendar` or a
link in the other language opened in Nepali again for a reader who had
switched to English. The Android app and the desktop widget already keep
the language in their settings.

## Decision

- **A tap on the switch saves.** The header's language link carries
  `data-lang`; a click on it saves that language under `patro-lang` in
  localStorage. Visiting a page in the other language by a link does not
  change the choice, and until the first tap nothing is saved and every
  page opens in its own language, as before.
- **A page in the other language goes to its twin** before it paints, with
  `location.replace` (so Back does not bounce), keeping its query and hash:
  `/ics?shared`, a colleague link's `#e=` and the calendar's `?date=` still
  work. The script is in each page's `<head>` (`design/lang.ts`, inlined
  with `set:html`, no extra request), on both sites, the tools' home page
  included. A page brought back from the back/forward cache checks again.
- **URLs stay per language.** No redirect on the server and no change to
  canonical or hreflang (`.arch/0006`): search engines have no storage, so
  each URL still serves its own language to them.
- **No twin, no move:** the not-found pages (which stand for any path), and
  tools written in one language only (some Loksewa questions).

## Cost

About 450 bytes of inline script per page, ~300 gzipped. A reader with a
saved language who opens a link in the other one loads two pages; the first
is stopped in its head and hidden until the second arrives. `/privacy` lists
the language.
