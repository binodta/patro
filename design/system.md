# The design system

One look for every page of 400bc.com, the calendar and the tools
(`.arch/0023`, `.arch/0027`). The values are in `design/tokens.css`; this
says how to use them.

## Rules

1. **Ink on paper.** Text and controls are `--ink`; secondary text
   `--muted`. `--sindoor` is only for what a printed patro shows red
   (holidays, Saturdays, days off) and the brand. `--accent` only where a
   figure is good or an answer right. Never a raw colour in a page.
2. **One box per page at most** (`.panel` on a tool). Everything else is
   text under a hairline rule (`--rule`).
3. **Type**: the reader's system font. Sizes come from the scale:
   `--fs-xs` 13 px (notes under a figure, cell text), `--fs-sm` 14 px
   (secondary lines, footers), `--fs-base` 16 px (body, every input),
   `--fs-md` 18 px (a field's value, a lead line), `--fs-lg` 20 px (section
   headings), `--fs-xl` 24 px, `--fs-h1` for the page title. Nothing smaller
   than 13 px. The display face is only for the numeral and पात्रो.
4. **Space** on a 4 px rhythm: `--s-1` to `--s-7` (4 to 48 px).
5. **Corners**: `--r-sm` 8 px for small controls and chips, `--r` 12 px for a
   panel or a field, `--r-pill` for buttons and tags.
6. **Width**: `--w-tool` for a tool, `--w-wide` for the calendar,
   `--w-index` for the home page's index. Gutters are `--gutter`.
7. **Every tap target** is at least `--tap` (44 px) tall.
8. **One focus ring**, from tokens.css. Don't restyle it.
9. **One footer**: the page's own links, then `SiteLinks.astro`.
10. **Speed first**: every page's CSS is inlined, so a page paints from one
    request. No web fonts for text, no CSS framework, no animation library.
    `npm run budget` fails over budget.
