# 0004: App data updates and the shared on-device state

Status: accepted, 2026-12-22. Builds `.arch/0001` §7 and D7 for the app and
the Android widget. Before this, new festival data needed an app release
(`.arch/0003`).

## What this is NOT

- **Not a server.** The app reads the same static files the site already
  serves, plus one more: `/data/manifest.json`.
- **Not a sync of anything personal.** The only setting on the device is the
  language. Nothing is sent anywhere; the check is plain GETs.
- **Not a partial update.** A set is used whole or not at all.
- **Not a way to go back.** A version is a hash of the set: it says *which*
  data. `revision` says *how new*, and the app only moves up (below).

## Example

The site publishes BS 2084 festival data. `go run ./cmd/patro-gen` writes
`events/2084.json` and a new `manifest.json`:

```json
{"schema":1,"version":"5be1…","revision":2,"files":[{"path":"range.json","sha256":"7a79…","bytes":51487},
 {"path":"events/2084.json","sha256":"…","bytes":24010}, …]}
```

The next time a phone opens the app (and at most once a day):

1. It GETs `manifest.json`. The version is not the one in use.
2. It GETs every listed file into `patro/data/5be1….part/`, and checks each
   one's sha256 and `schema`.
3. It renames the folder to `patro/data/5be1…/`, then rewrites
   `patro/data/current.json` whole: `{"version":"5be1…","base":"<bundled>","revision":2}`.
4. It deletes older sets and tells the widget to redraw. The widget shows
   2084's tithi at once; the app uses the new set from its next launch.

If any step fails, nothing changes and nothing is shown. The next check is
the next day.

## Decisions

**The manifest is generated, and its version is a hash.** `cmd/patro-gen`
writes `data/manifest.json` with each file's sha256 and length. The version
is the first 16 hex digits of a sha256 over the list. The generator stays
deterministic, so CI's drift check still holds.

**The manifest's `revision` orders the sets** (added 2026-12-23). The generator
reads the manifest it replaces: the same files keep its revision, new files
get one more. Before this the app followed whatever the site served, so an
app released before the site was deployed went back to the site's older data.
`src/plan.ts` decides, and is tested. To take back a bad data release, undo
the change in the seed or the list and regenerate, which gives a higher
revision. A plain `git revert` of `data/` lowers it, and phones that already
have the bad set would keep it.

**`current.json` is the one switch.** A set's folder is complete before
`current.json` names it, and `current.json` is written to a sibling and
renamed over. A reader therefore sees the old set or the new one.

**A downloaded set belongs to one build.** `current.json` records `base`,
the version of the data bundled into the app that downloaded it. A reader
uses the set only if `base` matches its own bundled version. After an app
update that ships newer data, an old download is ignored, so it can never
shadow fresher bundled data. If the site serves exactly the bundled set,
the download is dropped.

**The app and the widget read the same folder.** On Android, Expo's
document directory is the app's `filesDir`, which the widget (same package)
reads directly:

```
patro/settings.json          {"lang": "ne" | "en", "theme"?: "light" | "dark"}
patro/data/current.json      {"version", "base", "revision"}
patro/data/<version>/        manifest.json, range.json, events/<year>.json
patro/data/checked.json      {"at"}: the last finished check
```

Every reader falls back quietly: an unreadable `current.json` or set means
the bundled data. An unreadable `settings.json` means Nepali.

**The widget learns of changes by a broadcast.** `modules/patro-widget` is a
local Expo module with one function, `reload()`. It sends an explicit
broadcast to `PatroWidgetReceiver`, which redraws. The module cannot link
to the widget's classes: the widget is copied into the app module at
prebuild.

**The widget follows the app's language.** It reads `settings.json` on each
redraw: English month and weekday names and Latin digits, or Nepali. Tithi
and festival names stay as published, in Nepali, as on the English site.

**The app's theme is the phone's until the reader switches it.** The masthead's
switch works as the web's: choosing what the phone already shows forgets the
choice. The widget follows the same choice, and the phone's theme while there
is none (changed 2026-12-23: it followed only the phone, which read as a
fault beside an app in the other theme). Its paper is see-through.

**Network policy (§7):**
- Each GET has a 10 s timeout covering the body.
- It retries 3 times with jittered exponential backoff.
- These are only idempotent GETs.
- In development it uses the local dev server
  (`http://localhost:4321/calendar`, over `adb reverse`); release builds use
  `https://400bc.com/calendar` (`.arch/0005`).

## The way back

If a second kind of file ever needs updating (a font, a new schema), it is
added to the manifest. If the schema changes, the app refuses a set whose
files are not `schema: 1`, so an old app keeps its bundled data rather than
misreading a new shape.

## Verification

- `go test ./cmd/...`: `TestManifestMatchesTheFiles` checks every hash and
  length against the bytes written.
- `PatroCalendarTest`: the widget's lookup against every golden day.
- On a phone, with the dev server running:
  - serve a changed events file and manifest under `apps/web/public/data`;
  - open the app, and check that the widget shows the change;
  - check that `current.json` names the new set;
  - restore the files, reopen after a day (or delete `checked.json`), and
    check that the download is dropped.
