# 0019: Widgets other sites embed

Status: accepted, 2026-12-27

## Context

400bc.com is found by few searches, and few other sites link to it
(`.arch/0006`). Nepali news sites, blogs and shops often show today's date
or the gold price in a sidebar, from whoever offers a box to paste. A free,
fast box of our own puts a link to 400bc.com on each page that shows it.

## Decision

- **Two widgets:** today's Nepali date (`/embed/date`) and today's gold and
  silver price (`/embed/gold`), each also in English (`/embed/<kind>/en`).
  `?theme=light` or `dark` sets the colours; with neither, the visitor's
  system decides.
- **An iframe, not a script.** The host page runs none of our code, and the
  widget cannot read the host page or change its look. The code to paste
  (`apps/tools/src/lib/widgets/widgets.ts`) sandboxes the frame to scripts,
  its own origin (for `/api/gold`) and opening links in a new tab.
- **The credit is a plain link on the host's page**, under the frame:
  "Nepali date by 400bc.com". A link inside a frame is ours, not the host's,
  so it is not a link to us. It is visible, followed, and named only
  400bc.com: Google treats keyword-rich or hidden widget links as link
  schemes, so it carries neither. The page asks sites to keep it.
- **The date widget asks for nothing.** It holds six weeks of days, each
  made at build time over `@patro/core` (`lib/widgets/days.ts`), and shows
  the one that is today in Nepal (+05:45), turning over at Nepal midnight.
  Past its last day it shows a link to the calendar, never a wrong date.
- **The gold widget** holds the rates read at build time and asks the
  cached `/api/gold` only when they are not today's in Nepal.
- **Framing:** nginx sends `frame-ancestors 'self'` and `X-Frame-Options:
  SAMEORIGIN` on every page but `/embed/*`, so only the widgets can be shown
  on other sites (and /widgets can show its own previews).
- **Caching:** `/embed/*` is kept an hour by browsers and used a day longer
  while it is checked again (`stale-while-revalidate`), so a busy host page
  asks this server little. The embeds are `noindex`; `/widgets`, with live
  previews and the code, is the page in the sitemap and in both footers.
- **No tracking.** The widgets set no cookies and count nothing; `/privacy`
  says what a visitor's browser sends when a site shows one.

## Consequences

- A site that shows a widget makes its visitors' browsers ask 400bc.com for
  it. That is one small page an hour per visitor at most, and Cloudflare can
  cache it.
- More widgets (exchange rates, fuel) follow the same pattern: an embed page,
  its size in `widgetSize`, and a card on /widgets.
