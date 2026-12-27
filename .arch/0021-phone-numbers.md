# 0021: Useful phone numbers (/phone-numbers)

Status: accepted (Dec 2026). Applies to `apps/tools`.

## Why

The owner asked for a place on 400bc.com with Nepal's useful information and
phone numbers: police, ambulance, fire, hospitals, electricity and water. It
is a section of 400bc.com, not a separate site, so it builds on the site's
traffic and layout (`.arch/0018`).

## What it is

`/phone-numbers` (and `/phone-numbers/en`): four large dial buttons for 100,
101, 102 and 103, a search box, category chips, then every number as a card
with a tap-to-call `tel:` link and a Copy button. Search matches names and
notes in both languages and the digits with or without dashes, in Latin or
Devanagari. All numbers are in the page itself: no fetch, so it works from
cache and on a poor connection. Nothing is stored or sent; Copy writes to the
reader's own clipboard, so `/privacy` is unchanged.

## Where the numbers come from

`lib/phones/numbers.ts` holds every number with the source it was read from,
and each source with the day it was read. The rule is strict:

- A number goes in only when an official page, or a body publishing it for the
  public, gives it today: the body's own site first (Nepal Police, NEA, KUKL,
  Nepal Telecom, Ncell, the Prime Minister's Office, each hospital), then a
  government list (the Australian Embassy's May 2026 list of hospitals).
- When two official pages disagree, and neither is clearly current, the number
  is left out. On 2026-12-27 that dropped 11 hospital numbers from the Ministry
  of Health's list of central hospitals, which gives Bir Hospital's old
  number and, for Kanti Children's Hospital, Bir's.
- Each card names its source; the page lists every source with its date, and
  a link opens a GitHub issue to report a wrong number.

To change a number, read its source that day, edit `numbers.ts`, and move that
source's `checked` date. `numbers.test.ts` checks every entry has a source and a
number in a dialable form, that no number is listed twice, and the tel links.

## Not done here

No share image yet (`scripts/og.mjs` needs headless Chrome). Banks, airlines,
the airport and embassies are not listed: no official page for them was read.
