#!/usr/bin/env python3
"""Build patro's compact festival dataset from Sajilo's calendar-events.

Sajilo ships one JSON per (BS year, month) in `data/calendar-events/<year>/<month>.json`,
each carrying a `days` array with, per day: the BS day number (`n`), the tithi
(`t`), the festival/holiday text (`f`), and a public-holiday flag (`h`).

We keep only what the calendar needs — the tithi, the festival
text and the holiday flag — for the years that matter rather than all 18 bundled
years. The output is one file per year under `festivals/seed/`,
the directory the Go package embeds, keyed by month then day.

Usage:
    python3 tools/festivals/build.py <path-to-sajilo-repo> [years...]
"""
import json
import os
import sys

# Same Devanagari-digit map the Go side uses.
DEV = "०१२३४५६७८९"
ASCII = "0123456789"
TRANS = str.maketrans(DEV, ASCII)


def to_ascii_digits(s):
    return s.translate(TRANS)


def read_year(src, year):
    """Return {month: {day: {tithi, festival, holiday}}} for one BS year.

    `src` is the Sajilo repository root; its event data lives at
    `data/calendar-events/<year>/<month>.json`.
    """
    out = {}
    for month in range(1, 13):
        path = os.path.join(src, "data", "calendar-events", str(year), f"{month}.json")
        if not os.path.exists(path):
            continue
        payload = json.load(open(path))
        days = {}
        for row in payload.get("days", []):
            # Skip the trailing days of the previous month the source opens
            # with; only days that parse as a BS day number belong here.
            raw = to_ascii_digits(str(row.get("n", "")).strip())
            if not raw.isdigit():
                continue
            day = int(raw)
            if not (1 <= day <= 32):
                continue
            tithi = (row.get("t") or "").strip()
            festival = (row.get("f") or "").strip()
            holiday = bool(row.get("h"))
            if not tithi and not festival and not holiday:
                continue
            entry = {}
            if tithi:
                entry["tithi"] = tithi
            if festival:
                entry["festival"] = festival
            if holiday:
                entry["holiday"] = True
            days[str(day)] = entry
        if days:
            out[str(month)] = days
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    years = [int(y) for y in sys.argv[2:]] or [2082, 2083]
    root = os.path.join(
        os.path.dirname(__file__), "..", "..", "festivals", "seed"
    )
    root = os.path.abspath(root)
    os.makedirs(root, exist_ok=True)
    for year in years:
        data = read_year(src, year)
        path = os.path.join(root, f"{year}.json")
        with open(path, "w") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        days = sum(len(m) for m in data.values())
        print(f"BS {year}: {len(data)} months, {days} days -> {path}")


if __name__ == "__main__":
    main()
