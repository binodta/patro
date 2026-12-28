# 0023: One quiet look for the tools, the calendar's

Status: accepted, 2026-12-28. Built; checked at desktop and phone width, light and dark, in headless Chromium.

## Why

A reader said the site "looks vibe coded". A design review (the Impeccable
critique, 2026-12-28) agreed for the tools, not the calendar: the calendar's
numeral and month grid look authored, but the tools wore the stock look of a
generated site:

- a line icon on a pastel tile for every one of about 50 tools, each group in
  its own hue (red, amber, violet, green, blue, pink);
- every tool page on one template: icon tile and title, two pill buttons,
  the tool in a card, "how to use it" as three numbered circles in tinted
  boxes, then card after card, each heading with a book icon;
- boxes inside boxes (the gold page's four price cards inside its card, the
  EMI result's tinted box inside the card);
- three button styles (a navy panel's white pill, green rectangles on
  About, outline pills) and colours that are not the brand's;
- a 4 px coloured stripe down one side of the quiz's answers.

## Decision

The tools take the calendar's look: type, space and hairline rules, one box
per page at most, one colour system.

- **Colour.** Ink for text and controls; sindoor for the brand and for what
  the calendar shows red; `--accent` (green) only where a figure is good or
  an answer right. A group's or Loksewa subject's `hue` stays as data, but
  its tints are drawn nearly grey (`--tile-s`, `--icon-s` in the tools'
  `layouts/Base.astro`), so no page or part is its own colour.
- **Home page.** No icons or tiles: each group is a heading and a list of
  tool names in bold with their note under, rows split by rules, in columns.
  Today's date is the calendar's numeral on the page itself, not on a navy
  card. The group links are plain links. Sister sites keep their own small
  logos, which are theirs, not decoration. This replaces 0007's icon tiles:
  0007 added them because every row looked the same; now the bold names, the
  rules and the search do that work, and the tile grid had become the
  look the reader called generated.
- **Tool pages.** No tile beside the title and no tool name in the header
  (the breadcrumb has it). "How to use it" and "Questions" are two quiet
  links. The tool is the one box (`.panel`); an answer inside it is set off
  by a rule. What follows (`.card`: the steps, the guide, the questions) is
  plain text under a rule, with no icons in its headings. The steps are a
  plain numbered list. The related tools and the footer are plain links.
- **Gold.** Today's price for a tola of fine gold leads, large, as the
  calendar leads with today; the other three follow under a rule.
- **One button.** Ink, round-ended (`.button`); About's buttons use it.
- **Calendar.** Sharing is plain links, not pills; "other calendars" is
  body-sized ink, not small grey.

## Not changed

The two names, 400bc for the site and पात्रो for the calendar, each with
the eyes: which leads is the owner's call. Loksewa's own pages keep their
layout, in the now-grey tints. URLs, words, data and scripts are unchanged.
