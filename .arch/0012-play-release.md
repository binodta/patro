# 0012: Releasing the Android app and widget on Google Play

Status: accepted, 2026-12-23. The build and the listing are ready; the Play
account, the signing key and the testers are the owner's. Rules below were
read on Google's help pages on 2026-12-23 (links at the end).

Play lists apps, not widgets, so what is released is the whole app
`com.binodta.patro` with the widget in it. The listing leads with the widget.

## What this is NOT

- **Not a paid app.** No price, ads or purchases. (Nepal has no Play merchant
  registration anyway.)
- **Not automated.** The owner uploads each bundle by hand; no Play key is
  kept in CI.
- **Not iOS.**

## Decisions

**No exact alarm from Android 13.** Play allows `USE_EXACT_ALARM` to alarm and
timer apps and to calendars with event notifications. This app has no
notifications, so asking for it risks rejection. The permission is gone. The
widget uses an inexact alarm there, so after midnight in Nepal it can show
yesterday for a while, longest on a sleeping phone; the 30-minute update is
the safety net. `SCHEDULE_EXACT_ALARM` stays up to Android 12L only. *Way
back:* if the app ever gains event reminders, it qualifies.

**The upload key lives outside the repo.** `scripts/upload-key.sh` makes it and
writes its place to `~/.gradle/gradle.properties`; the config plugin signs a
release with it when it is named there, and with the debug key otherwise. Play
App Signing holds the real signing key. A copy of the key and its
properties, with the hh-ktm deploy key, is kept in `.cred/` at the repo root,
which git and the image build both ignore; it is never committed.

**The app says it is not from the government,** because it shows the official
holiday list.

**Store images come from a script.** `scripts/store.mjs` draws them from the
app's own screens, exported for the web, on one fixed day (Magh 18, 2083). Play
asks that screenshots show the real app, so the widget slide must be made from
a phone's screenshot; until one exists its file is named `1-widget-DRAFT.png`
and is not to be uploaded.

## What is ready

| Play asks for | File |
|---|---|
| Icon, 512 × 512, 32-bit | `apps/mobile/store/icon-512.png` |
| Feature graphic, 1024 × 500, no alpha | `store/{ne,en}/feature.png` |
| Phone screenshots, 2–8 (four at 1080 × 1920 to be promoted) | `store/{ne,en}/2-…5-*.png`, and the widget one to come |
| Title ≤ 30, short text ≤ 80, full text ≤ 4000 | `store/listing.json` |
| Widget picker preview, light and dark | `targets/android-widget/…/patro_widget_preview.png` |
| Privacy policy | https://400bc.com/privacy |

Already met: target API 36 (required since 2026-08-31), 64-bit, and 16 KB
memory pages.

## Phases

**1. Account (owner).** Open a Play Console account, pay the one-time fee and
verify identity: a Nepali photo ID, and a proof of address under 90 days old.
Google shows a personal account's legal name, country and developer email to
everyone, so use an address meant for the public.

**2. Key and bundle.** Owner: run `apps/mobile/scripts/upload-key.sh` in a
terminal and back up the key. Then build:

```sh
cd apps/mobile && npm run data && npx expo prebuild -p android --clean
cd android && ./gradlew :app:testDebugUnitTest :app:bundleRelease
# app/build/outputs/bundle/release/app-release.aab
```

Each later upload needs a higher `android.versionCode` in `app.json`.

**3. Internal test (a day).** Upload, install from Play on a real phone, and
check: the widget draws, follows the language and dark mode, survives a
reboot, and shows the new day the morning after. Take the widget screenshot.

**4. Closed test (14 days or more).** A personal account opened after
2023-11-13 must have 12 testers opted in for 14 days in a row before it may ask
for production. Invite 15 to 18, because someone who leaves resets their own
count. Ask them to use the widget daily and to write back: the application
asks what was learnt.

**5. Production.** Apply; review usually takes a week or less. Release to 20%,
then to everyone after a few days without crashes in Play's vitals.

From the first upload to the public: about four weeks. To be out before the
April rules below, the closed test should start by mid-February 2027.

## Answers for the Play Console forms

| Form | Answer |
|---|---|
| App or game, price | App, free |
| Category | Tools (or Productivity) |
| Ads | None |
| App access | All of it, no sign-in |
| Content rating | Reference or utility; "no" throughout |
| Target age | 13 and over. Including younger ages adds the Families rules |
| News, health, financial, government app | No to each |
| Data safety | No data collected or shared: see below |
| AI-generated images | The owner's call per image: these are drawn by a script from the app's screens, not by an image generator |

**Data safety.** The app's only traffic is a GET of the calendar data at most
once a day, over HTTPS, with no name, account or device ID. The server's log
does hold the IP address. Google asks for IP addresses to be declared by how
they are used, such as to find a location or identify a person; the log is used
only for faults and abuse. So "none" fits, and the owner makes the declaration.

## Progress

- **2026-12-23:** the app, the listing and Google's declarations are done in
  Play Console; the owner made the upload key; 1.0.0 (1) is out as an
  internal test for the owner alone. Cloudflare's visit measuring is off for
  400bc.com, so `/privacy` can say no tracking.
- **1.1.0 (3)** adds the 4x1 and 4x2 widgets, and see-through paper. It goes to the internal test once
  its widgets have been seen on a phone.
- **1.4.0 (8)**, 2026-12-26: red Sundays, Nepal Sambat and the Tibetan
  date (one, as the reader chooses), a steadier Today screen and month swipe,
  the notification-bar date on every phone, and the name "पात्रो Patro".
- **Next:** the owner installs it from Play and checks the widget overnight;
  then the closed test, which waits on 12 or more testers' Gmail addresses.

## Open

- **April 2027.** New apps and updates will need three foldable screenshots
  and must meet Google's basic quality tier on foldables. The app is locked to
  portrait and untested on one. This is needed for the first update after that
  date. New festival data reaches installed apps without an update (`.arch/0004`).
- **BS 2084 data** is due before 2027-04-14, and the listing's "BS 2075 to
  2083" changes with it.

## Success

- The bundle passes the pre-launch report with no policy warning.
- Installed from Play, the widget shows the right Nepal day the next morning.
- Production access is granted and the listing is public in both languages.

## Sources

- Target API: https://support.google.com/googleplay/android-developer/answer/11926878
- Testing for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Exact alarms: https://support.google.com/googleplay/android-developer/answer/16558241
- Store images: https://support.google.com/googleplay/android-developer/answer/9866151
- Data safety: https://support.google.com/googleplay/android-developer/answer/10787469
- Account details: https://support.google.com/googleplay/android-developer/answer/13628312
- Foldables: https://developer.android.com/blog/posts/google-play-adaptive-quality-standards
- AI labels: https://support.google.com/googleplay/android-developer/answer/17262077
