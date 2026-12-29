# 0024: A reader's own events, on their device (/ics)

Status: accepted (Dec 2026). Applies to `packages/core`, `apps/tools`,
`apps/web` and `pwa/`. Changes `.arch/0001` §2, which ruled out personal
events: the owner asked for this on 2026-12-28, after a tester asked for an
office calendar. Everything else in §2 stands: no accounts, no server, no
sync.

## Why

Offices in Nepal plan in BS: the annual day, leave, the board meeting on
Poush 15. Their calendars (Google, Outlook, the phone's) work in AD, and a
calendar's own yearly repeat drifts against BS. People want to type a BS date
once and see it in the calendar they already use, and to give colleagues the
same events.

## What it is

- `/ics` (and `/ics/en`) in `apps/tools`: type a BS date ("2083/09/15",
  "15 Poush 2083", "पुष १५", in either script; `@patro/core`'s `typed.ts`) or pick
  it from a small BS month, with the AD day shown. An event is all day by
  default, or timed (Nepal time), one day or several (leave), and can repeat
  every year on its BS date: that is written as one event per year, each on
  its own AD day, up to ten years and never past the data (BS 2090), with
  years from 2085 labelled provisional.
- The events are kept in the browser's localStorage (`patro.events`,
  `@patro/core`'s `myevents.ts`), at most 3000. They are never sent anywhere.
- Out: one `.ics` file (RFC 5545, `@patro/core`'s `ics.ts`), downloaded, or
  shared through the device's share sheet where the browser allows a calendar
  file (Safari does; Chrome's list of shareable types has no `.ics`, so it
  gets no Share button). A box adds the year's public holidays, only from an
  official list (`.arch/0002`) and only the holidays for everyone, with the
  same UIDs as `holidays.ics`, so a subscriber does not see them twice.
- In: an `.ics` file from Google, Outlook or a phone (with repeats, time
  zones, cancelled and moved instances), or one shared to the installed app
  (the manifests' `share_target`, `pwa/sw.js` keeps it in its own cache until
  `/ics` reads it) or opened with it on a computer (`file_handlers`). Nothing
  is added until the reader looks at the list and taps Add.
- A link for colleagues: the events, as base64url JSON, after the `#` of an
  `/ics` link, which browsers never send to a server. Opening it shows them
  with Add and Download, nothing more. At most 60 events per link.
- The calendar's month grid shows the reader's events: a mark on each day and
  a list under the grid. `MonthGrid.astro` has a few bytes of inline script
  that loads `scripts/my-events.ts` only when localStorage has events; it is
  built as one standalone file (`?worker&url`), so pages need no preload
  helper and a reader with no events loads nothing new.

- Events can be edited (an "every year" series as one), marked as leave, and
  spoken: where the browser has speech recognition, a large Speak button
  fills the title and finds a BS date in the sentence ("पुष १५ गते बैठक",
  `findTypedBS`); the reader checks both before Add. The browser's own speech
  service does the work (Google's in Chrome), which `/privacy` says; 400bc.com
  gets neither the sound nor the text. Where it cannot listen, the button
  asks for the keyboard's microphone instead (the phone's own dictation) and
  the date is taken out of the dictated title when the reader taps Done:
  Safari's service has no Nepali (`language-not-supported`), so any error
  other than no speech does this. An installed app on an iPhone
  (`navigator.standalone`) has `webkitSpeechRecognition` but it never
  listens there (Dec 2026), so it shows no Speak button at all (the owner's
  call, 2026-12-29). A touch device with no speech API gets the button
  for the keyboard too; a computer with none gets no button.
- In: a `.csv` from a spreadsheet (added 2026-12-29, asked by the owner), one
  event a row with BS dates, read by `@patro/core`'s `csv.ts`: columns
  `title,start,end,time,end_time,note,leave,yearly`, only the first two
  needed, in any order under a header (English or Nepali names), or in that
  order without one; commas, semicolons or tabs. Rows become events as the
  form makes them (a `yearly` row is a ten-year series), are shown before
  Add like an `.ics`, and rows it cannot read are named by line. The page
  describes the format and offers a sample file. Rows become events in `@patro/core`'s
  `csvEvents`, shared by the web and the app, with an id from each row's
  content, so importing the same file again updates its events rather than
  adding them twice. The Android app takes the same files: an Import button
  (Android's file picker, `expo-document-picker`, which needs no storage
  permission) and Open with for `.csv` as for `.ics`
  (`plugins/withPatroWidget.js`), asking before it adds anything.
- A leave counter: the reader sets leave days a year and whether the leave
  year starts in Baisakh or Shrawan; days of leave events in that year are
  counted, without Saturdays, public holidays and weekly days off
  (`isRedDay`), against it (`patro.leave` in localStorage).
- Each month's festival list on the calendar ends with "+ Add your own event",
  a plain link to `/ics` with the day (`?date=`) or month (`?month=`) filled
  in, so the calendar pages gain no script.
- Shared files and links credit the site: each event's description ends with
  "Made with 400bc.com/ics" and carries `URL:` back to the page (the line is
  dropped again on import), and "Code for a website" copies the colleague
  link as an HTML link for an office's own site.

## How a file is written, and why

- All-day events are DATE values with an exclusive DTEND (the day after the
  last day), as the RFC says and every calendar reads them.
- Timed events are written in UTC (`Z`), converted from Nepal's fixed +05:45,
  so no VTIMEZONE is needed and no importer can misread the zone.
- Lines end in CRLF and fold at 75 octets, never inside a UTF-8 character:
  Devanagari is three octets a letter, and a split letter shows as "?" in
  some importers.
- TEXT escaping of `\ ; ,` and newlines. A UID on every event, kept with it,
  so importing the same file twice updates rather than doubles where the
  calendar honours UIDs. A DTSTAMP of when the file was made.
- Reading: unfolds CRLF, LF or CR with a space or a tab; quoted parameters;
  UTC, floating (read as Nepal time), IANA zones through the browser's own
  time-zone data (for offsets only, never to format a date), Outlook's Windows
  zone names, and a custom VTIMEZONE's offsets as a last resort. RRULE with
  FREQ DAILY to YEARLY, INTERVAL, COUNT, UNTIL, BYDAY (with ordinals for
  MONTHLY and YEARLY), BYMONTHDAY, BYMONTH, EXDATE and RECURRENCE-ID; any other
  rule keeps only the first date and says so.

Checked on 2026-12-28 against Google Calendar's import help (files up to
1 MB: the page warns past that), Outlook's (Add calendar, Upload from file;
an import is a copy that never refreshes), Chromium's list of shareable file
types (no `.ics`), and Python's `icalendar` parser, which reads the output
back as written. Not checked on a real phone yet.

## The Android app

The same events, in `<document>/patro/events.json` (the web's format), on the
Today tab: marks on the grid, and under the month's festivals a large Speak
an event button, Add, the month's events (tap to change), Share and the leave
counter (`src/components/MyEvents.tsx`, `src/events.ts`).

- Speaking uses Android's own speech input (`RecognizerIntent`, through
  `modules/patro-widget`): no microphone permission, and the app gets only
  the words, which `findTypedBS` reads a date from. The reader checks the
  form before Save.
- Reminders, when the reader turns one on (on by default for a new event):
  a notification at 08:00 Nepal time the day before. The widget's receiver
  reads events.json after the app's RELOAD broadcast and on boot, clock and
  time-zone changes, and sets one inexact alarm for the next morning with a
  reminder (`Reminders.kt`). The permission to notify is asked only then.
- An .ics opened with the app (Files, Gmail, WhatsApp: "Open with") is read
  from its content:// address and added after the reader says so.
- Share sends the 400bc.com link with the events after the #: the app keeps
  no file-sharing library, and the colleague gets the .ics file on the site.

## Not done

Reminders: a browser can show a notification only while the page is open, or
through a push service, which needs a server; so the web app shows no
reminder it cannot keep. In the Android app they are local notifications
(planned with the app's personal events, after a test on a phone).

A shared office calendar that updates by itself needs a hosted feed: a server,
storage, edit rights and abuse controls. That is a separate decision for the
owner, written up beside this work, and not part of this record.
