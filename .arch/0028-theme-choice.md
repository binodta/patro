# 0028: A chosen theme stays until the reader changes it

Status: proposed, 2026-12-29. Applies to `apps/web`, `apps/tools`,
`apps/mobile` and `design/`. Checked by `apps/tools/src/lib/theme.test.ts`;
not yet looked at in a real browser or on a phone from this workspace.

## Why

The owner asked that once a reader picks a theme it is kept as their
preference until they change it.

The light/dark switch already saved a choice, on the web under
`patro-theme` in localStorage and in the app in `settings.json`, but with a
rule that undid it: choosing what the device already showed forgot the
choice, so the page followed the device again. A reader on a light phone who
tried dark and went back to light got light, then dark again when the phone
turned dark at night. The site also kept two copies of the switch script
(the calendar's `Base.astro` and the tools' `ThemeSwitch.astro`).

## Decision

- **A tap always saves.** The choice is kept until the next tap, whatever the
  device does later. Until a reader first taps, the page follows the device,
  as before. There is no third "follow the device" state on the web: one
  button, two looks, the same as before. (The desktop widget,
  `.arch/0013`, already offers System, Light and Dark in its settings.)
- **One script, both sites:** `design/theme.ts` holds the head script (before
  first paint: sets `data-theme` on `<html>` and the browser's bar colour) and
  the switch script, as strings inlined with `set:html`, so a page still needs
  no extra request. Every page of both sites, the ~14,000 day pages with the
  shared stylesheet included, uses the same `Base.astro` heads; `tokens.css`
  keys its colours on `data-theme`, so there is no flash of the other theme.
- **Kept in step:** a choice made in another tab (`storage` event), or on
  another page before Back brings this one out of the back/forward cache
  (`pageshow`), is applied at once.
- **The bar colour on the tools** (`theme-color`) now matches the calendar's:
  paper, light or dark as the theme is. Before, the tools had none.
- **Embeds are untouched:** `/embed/*` keep `?theme=` from the framing site, or
  the device (`EmbedFrame.astro`), and never read the reader's choice.
- **The app** keeps the choice the same way (`src/theme.ts`). On Android 12
  and later it also tells the system (`UiModeManager.setApplicationNightMode`,
  in `modules/patro-widget`), which draws the launch screen before any app
  code runs; with that, the launch screen opens in the chosen theme too.
  Older Android still draws the launch screen as the phone is, for a moment.
  The activity takes the theme change in place (`uiMode` in its
  `configChanges`, kept by `plugins/withPatroWidget.js`).

## Cost

Pages stay the same size within about 100 bytes gzipped: the shared switch
script is shorter than the indented copies it replaces, and the head script
and the tools' two `theme-color` tags add a little. Nothing new is stored:
`/privacy` already lists the theme.
