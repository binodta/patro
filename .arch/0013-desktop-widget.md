# 0013: The desktop widget for Linux, Windows and macOS

Status: accepted, 2026-12-23. First version built; run on Linux only so far.

## Goal

Today's Nepali date on the computer's desktop: the day, tithi, festival and the
next public holiday, and the month under it. It starts with the computer if the
reader wants, and works with no internet.

## What this is NOT

- **Not three native widgets.** The macOS and Windows 11 widget panels each
  need their own code, a paid developer account or a store. One small window that
  sits on the desktop does the same job on all three.
- **Not a second calendar.** It reads `data/` through `@patro/core`, like the
  web and the app. No date logic of its own.
- **Not online.** It makes no request. "Open the calendar" opens 400bc.com in
  the browser, and that is all.
- **No accounts, analytics or crash reports.** Settings stay on the computer.

## Decisions

**Tauri, not Electron.** Tauri draws with the web view the system already has,
so the `.deb` is 2 MB. Electron carries a browser of about 100 MB for one card.
(The AppImage does carry a web view, for Linux systems without one: 77 MB.) The price is a little Rust
(`src-tauri/src/main.rs`) and three web views to test in.

**One page, no framework.** `apps/desktop/src/main.ts` draws the card.
`shell.ts` holds every call to the window, and does nothing in a plain browser,
so the page can be worked on without Rust.

**On Linux it sits in the system's bar** (added 2026-12-23, by the owner's wish).
An icon shows today's number, red on a day off. A click opens the card
beside the bar, and a click elsewhere closes it. This is the default there; the
card can also stay on the desktop or on top. The protocol is StatusNotifierItem,
through the `ksni` crate: Tauri's own tray icon needs a GTK library and gives
no click events on Linux. The page draws the icon, so Rust holds no date.
A stock GNOME shows no such icons (Ubuntu's does). There the card opens by
itself, 10 seconds after the program. Windows and macOS have no icon yet.

**Settings are in the card, not in the icon's menu,** because not every desktop
has the icon. Opening the program again opens the card.

**On Linux it runs as an X11 program.** Wayland lets no program place its
window, keep it below others or stay out of the taskbar. The layer-shell protocol
does, but GNOME lacks it. X11 programs run on every Wayland desktop.
How far each desktop honours "below" is its own choice.

**The page may do little.** The capability file allows its own window's size,
level and closing, start-up, and opening addresses under
`https://400bc.com/calendar`. The CSP lets it load only its own files.

## Known limits

- **New festival years need a new version.** The data is bundled. A daily update
  like the app's (`.arch/0004`) needs a CORS header on `/calendar/data/` and an
  answer to Cloudflare's bot check. BS 2084 is due by 2027-04-14: either is
  needed by then. Without it the dates stay right, and the card says that the year's
  festivals are missing.
- **Not signed.** Windows SmartScreen and macOS Gatekeeper warn about it. An
  Apple Developer account and a Windows certificate both cost money: the
  owner's decision. macOS builds carry an ad-hoc signature, which Apple silicon
  needs to run at all.

## Building and releasing

`.github/workflows/desktop.yml` builds on GitHub's own Linux, Windows and
macOS machines, starts each program to see that it stays up, and keeps the
installers as the run's artifacts. A tag `desktop-v<version>` also makes a draft
release, which the owner checks and publishes.

| System | File |
|---|---|
| Linux | `.deb` (Ubuntu 24.04 or later, Debian 13), `.AppImage` |
| Windows 10, 11 | `-setup.exe`, for one user, no administrator |
| macOS 13 or later | `.dmg`, Intel and Apple silicon |

## Verification

- `nextHoliday` is tested in `packages/core`, and the lookup against
  `data/golden/days.json` as before.
- The page in a browser: both languages and themes, Nepal's midnight, a
  provisional year, a day past the data, broken saved settings.
- 400bc.com's month grid was made to stay put in the same way (all 365 days of
  BS 2083 measured at four widths).
- The program itself on Linux: size, level, one copy only, remembered place. The
  icon in Xfce's panel: click, click elsewhere, Escape, the menu, no panel at all,
  and the number at Nepal's midnight with the card closed.

## Next

1. Try the Windows and macOS builds on real computers.
2. A download page on 400bc.com, and a line in `/privacy`, with the first release.
3. Data updates, before BS 2084.
