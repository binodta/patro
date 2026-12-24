# 0014: Disaster alerts at /alerts

Status: accepted, 2026-12-24. Built: web page in both languages; not yet in the app.

## Goal

One page that says whether a flood, heavy rain, road closure or fire warning is
in force in Nepal now, lists the air pollution alerts of the last day, and shows
the latest disaster incidents. It comes from np-search's live-data module
(`np-search/.arch/0005`), which reads the same government source.

## What this is NOT

- **Not a server.** np-search polls with a Go process. Here, nginx proxies
  BIPAD and caches the answer, as it already does for the price tools
  (`.arch/0008`). No process of ours runs, and `.arch/0001` §2 still holds.
- **Not our own judgement.** Titles, descriptions and times are BIPAD's,
  passed through as published, as tithi and festival text are. The page only
  sorts the warnings by time and groups repeats. It colours one thing: a
  warning in force.
- **Not notifications.** Pushing a warning to a phone needs a server and
  knowing where the reader is. Both are out of scope (`.arch/0001` §2).
- **Not earthquakes or rivers, yet.** seismonepal.gov.np is an HTML page that
  did not answer from the build machine. River levels come over socket.io,
  which nginx cannot cache. Each would need its own decision.

## Source

BIPAD, the government's Building Information Platform Against Disaster:

| Proxy | Source | Cached |
|---|---|---|
| `/api/alerts` | `bipadportal.gov.np/api/v1/alert/?limit=100&ordering=-created_on&public=true&fields=…` | 10 min |
| `/api/incidents` | `bipadportal.gov.np/api/v1/incident/?limit=20&ordering=-incident_on&fields=…` | 10 min |

- **`fields=` takes snake_case names** (`title_ne`, `reference_type`,
  `expire_on`) and answers in camelCase. With it, 100 warnings come to about
  20 KB (6 KB gzipped). Without it, each row carries its wards, population
  counts and raw gauge record: about 300 KB.
- **Only `hazard=<id>` filters.** `reference_type=`, `__in` and date filters
  are ignored. So the page asks for the newest 100 and sorts them itself. In
  December that reaches back three months.
- **BIPAD's `count` is a sentinel** (int64 max), not a row count.
- The hazard list is not read. `referenceType` (river, rain, road, fire,
  pollution) is the category the page needs, and incident titles already
  name the hazard ("Fire at …").

The addresses are written twice: in `apps/tools/src/lib/prices/prices.ts`
`SOURCES`, for the build, and in `deploy/nginx.conf`. Change both together.

## Decisions

**D1. In force means until its end, or one day.** A warning is in force until
its `expireOn`. One with no end is in force for its first 24 hours (`NO_END`).
np-search counts it as in force forever, which on 24 December would have shown
a 5 November flood warning in Surkhet as current.

**D2. One line per place.** BIPAD repeats a warning for a place as a river
rises and falls: Gaurishankar-9 was warned again and again over 18–19
December. The newest warning for a kind and place stands for the rest.
Incidents with the same title on the same day are listed once, with the
number of reports.

**D3. An old copy is never an all-clear.** Three things can be old: the
page's own copy (built daily), a copy nginx serves while BIPAD is down
(`proxy_cache_use_stale`, up to 30 days), and one the browser holds after a
failed refresh. nginx sends `X-Cache-Status` (STALE for the second). With
any old copy, "no warning is in force now" becomes "none was in force when
last read", next to the time it was read. The browser draws nothing from
the page's copy until its own request has answered or failed, so a warning
that ended since the build never shows as in force.

**D4. Sections.** The page shows, in order:
1. Warnings in force (red line, then the list).
2. Air pollution, last 24 hours, folded: about 80% of the feed, and none of
   it has an end.
3. Warnings that ended in the last week, folded.
4. Incidents by the day they happened (`incidentOn`, or the report's day when
   `incidentOn` is later, which is a slip).

Days are written in BS through `@patro/core` over the months the page carries
(last year, this year, next). A day in a provisional year (BS 2085+) is
written in AD, because a timestamp has no room for the label.

**D5. Refresh.** The browser asks again every 10 minutes while the page is
in view, and on return to the tab after longer. That matches nginx's cache,
so readers cost BIPAD at most one request per proxy per 10 minutes.

## Later

- **The app and widget.** Both can read `/api/alerts` the way the app reads
  data updates (`.arch/0004`). Showing only nearby warnings needs the
  reader's district, chosen by the reader and kept on the phone.
- **Earthquakes,** once seismonepal answers reliably from the cluster.
