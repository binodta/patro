# Design references and tokens

The design direction is in `.arch/0001` §3c. This file records what was taken
from where. The tokens themselves are in `design/tokens.css`, shared by both
sites, and `design/system.md` says how to use them (`.arch/0027`).

## References (Awwwards, read 2026-12-22)

Inspiration only: no layouts or assets are copied.

| Site | Award | What we take |
|---|---|---|
| booleanSequence (booleansequence.niceunderground.xyz) | SOTD, 2026-12-18 | Two colours and nothing else; type as the image |
| Baseline Studio (baseline.agency) | SOTD, 2026-12-20 | A typography-led two-colour page with no decoration |
| Quynh Folio (quynh.moe) | SOTD, 2026-12-17 | One accent colour, used only where it means something |
| Interactive Calendar (onlinecalendar.site) | Nominee, 2025-09-16 | The closest functional match: a clean single-page calendar with holidays |
| Design Calendar (designcalendar.io) | Honorable, 2020-10-09 | A counter-example: colourful and illustrative, which we deliberately don't do |

Read again 2026-12-23 for the home page: Awwwards' own listing pages (search
first, a few filters, then a grid of cards). Taken: the search, a few named
groups, cards. Ours hold a group each, not one tool each, so there are eight
things to scan and not 38. The date's card is the page's one dark block.

Not taken: the GSAP, canvas and scroll-driven motion these sites use. It
doesn't fit the §3b budget.

## The idea

A printed Nepali wall patro: black ink on paper, with Saturdays and holidays
in red. The day numeral is the page's one bold element. Everything else is
quiet.

## Tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| paper | `#fafaf8` | `#16172a` | background |
| card | `#ffffff` | `#1f2036` | a block that stands on its own: a form, a list, a group of tools |
| ink | `#22223b` | `#edebe4` | text |
| muted | `#6b6a7a` | `#a3a1b3` | secondary text |
| rule | `#e3e2dc` | `#2c2d45` | grid lines |
| sindoor | `#d0201a` | `#ff5a4e` | red days only (holidays, Saturdays), and the wordmark |

- **Display:** Eczar ExtraBold (OFL), subset to numerals and पात्रो, 3.5 + 2.2 KB.
  It replaced Rozha One, whose Devanagari digits ०-९ are drawn as Latin 0-9.
- **Text:** the reader's system Devanagari font.
- **Scale:** 1.25 ratio from 1rem.
- **Motion:** one moment. Cross-document view transitions morph the numeral
  and the month title when you navigate. They are off under
  `prefers-reduced-motion`.
