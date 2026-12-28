# 0022: 400bc.com as an installable app that works offline

Status: accepted, 2026-12-28. Built; tried offline in headless Chromium, not
yet on a phone.

## Goal

Readers asked for the calendar as an app without installing the APK, on
Android and iPhone, with the tools easy to reach, and working offline. This
is `.arch/0006`'s "installable and offline" step, widened from the calendar
to the whole site.

## Decisions

- **The app is all of 400bc.com, opening on the calendar.** One manifest per
  language (`apps/tools/public/manifest.webmanifest`, `manifest-en`), scope
  `/`, `start_url` `/calendar` or `/calendar/en`, one `id` (`/`), so a reader
  installs one app whichever language they started in. Long-press shortcuts
  were left out: the tab bar covers them.
- **A tab bar, only in the installed app.** `pwa/AppBar.astro` (Calendar,
  Festivals, Tools, About) is in every page of both sites, shown only under
  `display-mode: standalone`; a browser tab looks as it did. It is a few
  hundred bytes of HTML and CSS and no JavaScript.
- **An About page** (`/about`, `/about/en`, in the tools' frame): what the
  site is, how to install it (the browser's own install button where it
  offers one, and the steps for Android, iPhone and computers), "save for
  offline", the Android app, privacy, widgets and where to report a mistake.
- **Offline first.** One service worker for the whole site, at `/sw.js`
  (served from `apps/tools/dist`, so its scope is `/` with no extra header),
  written by `pwa/build.mjs` after both builds:
  - Pages come from the network and are kept; offline, at once, or when the
    network takes over 2.5 s, the kept copy. (They were first served from the
    device and refreshed behind it, but then a fix reached a reader one visit
    late: on 2026-12-28 a reader still had the broken /clipper after its fix
    was live.) A kept calendar page from an earlier day corrects its own date
    (`today.ts`, the tools' `home.ts`).
  - Install keeps every hashed script and stylesheet under 200 KB (so a page
    saved later works offline), the fonts, range.json and this BS year's and
    the next's events, and the core pages in both languages: the calendar,
    converter, festivals, the tools' home, About and the 404 pages. That is
    about 0.75 MB before compression, ~0.2 MB on the wire, once.
  - Pictures, and the two PDF libraries (over 200 KB), are kept when first
    used.
  - "Save for offline" on About keeps every tool's page and this year's
    months in that language, and asks the browser to keep the storage
    (`navigator.storage.persist`).
  - A page never saved, offline, gets the 404 page marked `data-offline`: the
    calendar's renders any day from range.json (`fallback.ts`, now also days
    inside the pre-rendered window), and both say "offline", not "not found".
  - `VERSION` is a hash of the precached files but the pages (whose HTML
    changes daily), so a new worker installs only when code or data change.
    It saves the pages the old one kept again, from the server (not the
    HTTP cache), then the old caches are deleted.
  - `/api/*` (live prices and warnings), `/embed/*` (framed by other sites)
    and the ICS feeds are left to the network: a stale price or an old
    disaster warning must not look current.
- **`/sw.js` is never cached** (`no-cache` in `deploy/nginx.conf`), and the
  manifests are served as `application/manifest+json`.
- **No notification.** A web page cannot keep a notification pinned or
  change it at Nepal midnight without a push server, which `.arch/0001` §2
  rules out; the owner chose to drop it (2026-12-28). The Android app's
  notification (`.arch/0015`) stays the way to get it.

## Limits

- iPhone: installing is Safari's Share, Add to Home Screen; there is no
  install prompt to offer. Safari may clear a site's storage after weeks
  unused, so offline pages can need one visit online again.
- A month page saved on an earlier day keeps that day's "today" mark until it
  is opened again online; the home page and day pages correct themselves.
- An offline day rendered by the 404 page has both dates and the weekday,
  not the tithi or festival.
- Lighthouse's installability check is to be added to CI with `.arch/0001` §8.
