# 0007: 400bc.com's own home page, served by the calendar's image for now

Status: **accepted** (2026-12-22), built and deployed. Supersedes the root
redirect in `.arch/0005`.

## Changed 2026-12-27: an icon per tool, groups in reading order

The owner found the right tool hard to find. Audit: 34 tools in 7 cards,
plus the calendar's 6 pages and 3 sister sites; no icons, so every row
looked the same; CSS columns, so on a wide screen the cards read top to
bottom, then the next column, not in their listed order; the group chips
had no calendar chip and scrolled out of view; and the sister sites sat
inside the money and everyday cards, among tools that stay on the site.

(Superseded in part by `.arch/0023`, 2026-12-28: the icons and tints are gone; bold names, rules and the search carry the rows.)

Now every row starts with a line icon on a tile tinted by its group's hue
(`hue` in `groups`, the icons in `apps/tools/src/lib/icons.ts`, held once
in an inline sprite and drawn in `currentColor`, so both themes need only
four lightness values). The cards are a grid, read left to right. The
group chips carry the same icons, start with the calendar, and on a phone
are one sideways-scrolling row that stays at the top. The groups are in
the order most readers need them: prices, photos and PDF, exams, Nepali
writing, money, land and vehicles, everyday. The Patro Android app (its
Play closed-test opt-in, with the app's own icon) and the sister sites
have a card of their own, last; the app is also in the calendar's card, each with its own logo, taken from its
site and kept in `apps/tools/public/sites/` (96 px PNGs, loaded lazily;
Landscapes of Nepal's white logo sits on a tile of the date card's ink, in both themes). URLs, titles, descriptions and structured
data are unchanged, and every tool page builds byte for byte as before.
The first view grows from about 11.7 to 14.7 KB gzipped.

The idea of category chips with an icon each, and rows that carry one
small label, came from how Awwwards lays out its own directory; nothing
was copied.

## Changed 2026-12-23: cards, a search, one language at a time

The page had grown to 33 tools in one ungrouped list, each written twice.
Now `/` is Nepali and `/en` English, like every tool. Today's date and the
calendar's pages come first, then a card per group of tools (`groups` in
`apps/tools/src/lib/tools.ts`; a tool names its group). A search looks
through both languages' names and notes, on the phone; nothing is sent. A
tool page's footer lists its own group, no longer every tool. So "no script"
below no longer holds: `src/scripts/home.ts` runs the search, and corrects the
date from this BS year's and the next's months, held in the page. A copy older
than those shows no date.

## Goal

`https://400bc.com/` shows what the domain offers instead of redirecting:
the calendar first, then its tools (converter, age calculator, this year's
holidays, festivals, calendar subscriptions), in Nepali and English.

## What this is NOT

- **Not a separate service yet.** There is one product on the domain, so
  a second image and Ingress path for one static page would cost more
  than it gives. The page is written by `apps/web/scripts/home.mjs` and
  baked into the calendar's image, served by its nginx at `=/` only.
- **Not a list of tools that do not exist.** Land, gold and words are
  listed when they ship, not before.
- **No script, no analytics.** About 2 KB gzipped, its stylesheet inline,
  the calendar's wordmark font from `/calendar/fonts/`.

## Examples

| Request | Answer |
|---|---|
| `GET /` | 200, the home page, `Cache-Control: public, max-age=300` |
| `GET /index.html` | 404: one address for the page |
| `GET /patro/2083/09` | 301 to `/calendar/2083/09`, as before |
| `GET /robots.txt` | allows all, names every tool's sitemap (since `.arch/0008`) |

## Design

- Built on every `npm run build` (`home.mjs`, after Astro), because it names
  the current BS year's holiday list, from `data/range.json` and the Nepal
  day. `apps/web/root/` is ignored by git, like `dist/`.
- `deploy/Dockerfile` copies `root/index.html` to the nginx root, and
  `deploy/nginx.conf` serves it at `location = /`.
- Canonical `https://400bc.com/`, a `WebSite` JSON-LD, and the calendar's
  English share image.

## When the second tool ships (the path back)

Superseded by `.arch/0008`: the land converter, the second tool, joined
this repo and image instead, and `home.mjs` now writes `robots.txt` too.
What follows was the plan before that.

The home page moves out of this repo into its own small image (or the
first other tool's), with its own Ingress path `=/`. `robots.txt` moves
with it and lists every tool's sitemap. This image then answers only
`/calendar`, `/patro` and `/healthz`.

## Verification

- [x] `deploy/test.sh`: `/` is 200 with "Nepali Patro", `/index.html` 404;
      23 checks pass.
- [x] Screenshots at 412 px (light and dark) and 1280 px: no overflow.
- [x] Live: `https://400bc.com/` returns the page.

## The logo

"400bc" in Eczar ExtraBold, its zeros a pair of eyes looking for something,
in the sindoor red: what the site is for. `apps/tools/src/components/Logo.astro`
draws it inline (outlines, so no font to load); on the home page the eyes
look round once, by CSS alone, and glance again on hover or focus, as in
every tool's header. They stay still under reduced motion. The tab
icon is the eyes on red. `brand/` holds both as files for other uses. The
Patro app's icon is the same eyes, by the owner's decision of 2026-12-23
(`apps/mobile/scripts/icons.sh` draws its files; it was a cream प before).

## The mascot

A yeti in the logo's red-ringed eyes, as glasses, looking for something
(the owner's choice, 2026-12-24; the pictures were made with AI). The logo
stays as it is. `brand/mascot/` holds five poses, and `Yeti.astro` with
`yeti.ts`, which both sites' 404 pages use: his eyes are drawn over the picture
so that they follow the pointer and blink, and a tap brings the next pose. One
picture (24 KB) loads with the page, the others only when he is pointed at,
focused or tapped. He stays off a day the calendar's 404 page renders itself,
stands still under reduced motion, and stores nothing. Keep him off pages in
the byte budget unless the owner asks. In the app he greets readers on the
About tab (`apps/mobile/src/components/Yeti.tsx`), from the same pictures and
`poses.ts`; the calendar screens stay without him.
