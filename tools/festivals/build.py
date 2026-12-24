#!/usr/bin/env python3
"""Build patro's compact festival dataset from Sajilo's calendar-events.

Sajilo ships one JSON per (BS year, month) in `data/calendar-events/<year>/<month>.json`,
each carrying a `days` array with, per day: the BS day number (`n`), the tithi
(`t`), the festival/holiday text (`f`), and a public-holiday flag (`h`).

Every row is checked against patro's own engine, through data/range.json
(regenerate it first): each month must list every day exactly once, and each
row's AD day of month (`e`) must match the engine's conversion. A month that
needs six rows wraps its last days into the first cells of Sajilo's 35-cell
grid, so a leading "३०" is this month's day 30, not last month's.

We keep only what the calendar needs — the tithi, the festival
text and the holiday flag — for the years that matter rather than all 18 bundled
years. The output is one file per year under `festivals/seed/`,
the directory the Go package embeds, keyed by month then day.

Usage:
    python3 tools/festivals/build.py <path-to-sajilo-repo> [years...]
"""
import datetime
import json
import os
import sys

# Same Devanagari-digit map the Go side uses.
DEV = "०१२३४५६७८९"
ASCII = "0123456789"
TRANS = str.maketrans(DEV, ASCII)

# Tithis the source has wrong: (year, month, day): (its text, the published one).
# 2083-4-8 repeats the day before's; Hamro Patro has the tenth, which also fits
# the eleventh the day after (checked 2026-12-23).
CORRECTIONS = {(2083, 4, 8): ("नवमी", "दशमी")}


# Some of the source's text was saved as UTF-8 read back as Windows-1252
# ("à¤¦à¤°" for "दर"): BS 2077 and 2078 have such days. The bytes are all
# there, so undoing it gives back the published text unchanged. Bytes that
# Windows-1252 leaves undefined came through as their Latin-1 characters, and
# a no-break space (the last byte of ठ, ठा) sometimes as a plain space.
GARBLED = ("à¤", "à¥")


def repair(text):
    if not any(g in text for g in GARBLED):
        return text
    out = bytearray()
    for ch in text.replace("à¤ ", "à¤\xa0"):
        if ord(ch) < 0x80:
            out.append(ord(ch))
            continue
        try:
            out += ch.encode("cp1252")
        except UnicodeEncodeError:
            out += bytes([ord(ch)]) if ord(ch) < 0x100 else ch.encode("utf-8")
    fixed = out.decode("utf-8")
    if any(g in fixed for g in GARBLED):
        sys.exit(f"could not repair {text!r}")
    return fixed


def to_ascii_digits(s):
    return s.translate(TRANS)


def engine_months(year):
    """{month: (first AD day, day count)} for a BS year, from data/range.json."""
    path = os.path.join(os.path.dirname(__file__), "..", "..", "data", "range.json")
    months = json.load(open(path))["years"][str(year)]
    return {m["m"]: (datetime.date.fromisoformat(m["start_ad"]), m["days"]) for m in months}


def read_year(src, year):
    """Return {month: {day: {tithi, festival, holiday}}} for one BS year.

    `src` is the Sajilo repository root; its event data lives at
    `data/calendar-events/<year>/<month>.json`.
    """
    out = {}
    engine = engine_months(year)
    for month in range(1, 13):
        path = os.path.join(src, "data", "calendar-events", str(year), f"{month}.json")
        if not os.path.exists(path):
            continue
        payload = json.load(open(path))
        start, length = engine[month]
        days = {}
        seen = set()
        for row in payload.get("days", []):
            # Skip the trailing days of the previous month the source opens
            # with; only days that parse as a BS day number belong here.
            raw = to_ascii_digits(str(row.get("n", "")).strip())
            if not raw.isdigit():
                continue
            day = int(raw)
            if not (1 <= day <= length) or day in seen:
                sys.exit(f"BS {year}/{month}: day {day} is outside the month or listed twice")
            seen.add(day)
            ad = start + datetime.timedelta(days=day - 1)
            ad_day = to_ascii_digits(str(row.get("e", "")).strip())
            if not ad_day.isdigit() or int(ad_day) != ad.day:
                sys.exit(f"BS {year}/{month}/{day}: source says AD day {row.get('e')!r}, engine says {ad}")
            tithi = repair((row.get("t") or "").strip())
            if (year, month, day) in CORRECTIONS:
                wrong, right = CORRECTIONS[year, month, day]
                if tithi not in (wrong, right):
                    sys.exit(f"BS {year}/{month}/{day}: source now says {tithi!r}; look at CORRECTIONS again")
                tithi = right
            festival = repair((row.get("f") or "").strip())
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
        if len(seen) != length:
            sys.exit(f"BS {year}/{month}: source lists {len(seen)} days, engine has {length}")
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
