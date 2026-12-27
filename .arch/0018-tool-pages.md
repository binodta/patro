# 0018: One layout for every tool page

Status: proposed (Dec 2026). Applies to `apps/tools` and the calendar's
`/converter` and `/age`.

## Why

The owner asked for every tool on 400bc.com to explain itself at a glance:
what it is, how to use it, and where it sits among the rest. Each page had a
title, a line and its form, and then its source, questions and links ran on
as one column of text with nothing to tell the parts apart. There were no
steps. The home page (`.arch/0007`) already gives every tool an icon and every
group a colour; the tool pages did not.

## What a tool page is now

Top to bottom, the same on every tool:

1. **Head** (`components/ToolHead.astro`): All tools › the tool's group, then
   the tool's icon on its group's tint beside its h1, the one line on what it
   does (the view's own intro, or the tool's note from `lib/tools.ts`), and
   two chips that jump to the steps and the questions.
2. **The tool** in one card (`.panel`), first, so it is in the first screen
   on a phone. The view's markup inside it is unchanged.
3. **How to use it** (`components/HowTo.astro`): three numbered steps from
   `lib/howto.ts`, in the words of the tool's own labels. The build fails on a
   tool with no steps. Steps promise nothing the tool does not do.
4. **The explanation** (`Guide`) and **questions** (`Faq`), each section a
   card with an icon.
5. **You may also need** as cards with each tool's icon on its own group's
   tint, and the footer's tools as chips with icons.

The tint is the group's `hue` (`lib/tools.ts`), set on the body as `--h`,
with the home page's lightnesses per theme, so a tool reads as part of its
group everywhere. Icons are the home page's (`lib/icons.ts`), plus a few for
the page's own parts (`lib/ui-icons.ts`); all are `aria-hidden` beside words
that say the same.

## What did not change

Every URL, title, description, canonical, hreflang and piece of structured
data is byte-for-byte the same (checked over all 736 built pages), and so is
every h1's text and every script: the built JavaScript is identical, and the
views keep every `data-` hook the scripts look up. The tool pages grow by up
to 1.7 KB gzipped (the inline icons), well inside `.arch/0001` §3b.

## Not done here

`/loksewa`'s pages have their own redesign under way and keep their layout,
apart from the shared footer and related links. The home page is
`.arch/0007`'s. No screenshots were taken in the workspace: it has no browser.
