# 0015: Today's date in the notification bar, and the AD date on the widget

Status: accepted, 2026-12-25. Built: Android. Not yet tried on a phone.

## Goal

Readers asked for two things common in Nepali calendar apps:

- **The AD date on the widget,** next to the BS date, as the app's hero
  already shows it.
- **Today in the notification bar:** the BS day as the status-bar icon, and
  in the shade the BS date, the AD date, the tithi and any festival. It stays
  there (sticky) until the reader turns it off in the app.

## Decisions

- **Off until the reader turns it on.** A switch on the About tab; the choice
  is `"notification": true` in `settings.json`, which the widget already reads
  (`.arch/0004`). On Android 13+ turning it on asks for `POST_NOTIFICATIONS`;
  declining leaves it off, with a link to the phone's settings.
- **Drawn by the widget's code, not a second copy.** `DateNotification.kt`
  sits beside `PatroWidget.kt` and reads the same `WidgetData.snapshot`. The
  widget's receiver redraws it with the widgets: the Nepal-midnight alarm, a
  clock, time-zone or app update, a reboot, and the app's `RELOAD` after a
  setting or data change. The alarm now runs while widgets are placed *or* the
  notification is on.
- **Sticky without a foreground service.** It is posted `ongoing`, which up to
  Android 13 cannot be swiped away. Android 14 lets the reader dismiss any
  notification, a foreground service's included, so no app can stop the
  swipe; a dismissed one is posted again from its delete intent. A foreground
  service would add a permission, a Play declaration and a running process for
  nothing more.
- **Quiet, but in the status bar.** Channel `date`, importance DEFAULT with no
  sound or vibration: never a sound, vibration, badge or pop-up (a pop-up needs
  HIGH). The first build used channel `today` at LOW, and a reader saw nothing:
  many phones keep LOW ("silent") notifications out of the status bar, as
  Samsung's and stock Android's "hide silent notification icons", ColorOS and
  MIUI do. An app cannot raise a channel's importance, so `today` is deleted
  and `date` replaces it. It is local to the phone.
- **Posted again whenever the app opens,** if it is on: some phones' battery
  savers stop an app and clear its notifications, and a stopped app hears no
  alarm until it is opened. If a phone refuses the numeral bitmap as the
  status-bar icon, it is posted with the app's own icon rather than not at all.
- **The status-bar icon is the day's numeral** in the display font, drawn to a
  24dp white bitmap; Android uses only its alpha.
- **The AD date** comes from `PatroCalendar.toAD`, plain civil arithmetic over
  the day number (`.arch/0001` D2 allows date arithmetic), tested against
  every golden day. The AD month names are core's, copied, never the phone's
  locale data (CLAUDE.md: never `Intl`).

## Where the AD date goes on the widget

- **Small:** a last line under the weekday and tithi, day and month; on a
  wide one with the year. Last, so a low widget cuts it first, as the app's
  hero orders it. The numeral is 56dp, not 64, to make room.
- **Strip:** where it is wide enough for the next holiday, the AD day and month
  follow the BS month in place of the BS year. The tithi and the holiday keep
  their width.

## Limits

- From Android 13 the midnight alarm is inexact (`.arch/0012`), so the
  notification may change some minutes after Nepal midnight, as the widget does.
- If the reader blocks the channel or revokes the permission, it disappears
  quietly; the switch shows off the next time the About tab opens.
- The Play listing's widget previews (`scripts/store.mjs`) need redrawing.
