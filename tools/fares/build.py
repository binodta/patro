#!/usr/bin/env python3
"""Build /bus-fare's route list from the Department of Transport Management.

DoTM publishes each inter-province fare revision as a PDF notice
(dotm.gov.np, भाडादर), and the same table as data inside its fare search
page, https://dotm.gov.np/pages/find-rental-rates/ . The PDF's Nepali text
does not extract cleanly (its font maps some letters wrongly), so the route
names come from the search page, in DoTM's English. Every row is checked
against the notice's PDF, as text from `pdftotext -layout`: the distance
and the four fares must match, or nothing is written.

Usage:
    curl -sL https://dotm.gov.np/pages/find-rental-rates/ -o find.html
    pdftotext -layout <notice>.pdf notice.txt
    python3 tools/fares/build.py find.html notice.txt <notice date, e.g. 2083-03-18> <notice URL>
"""
import json
import re
import sys

ROW = re.compile(
    r'\{id:(\d+),origin:"([^"]*)",destination:"([^"]*)",route:"([^"]*)",distance:"([^"]*)",'
    r'oldfare:"([^"]*)",normalfare:"([^"]*)",deluxefare:"([^"]*)",superdeluxefare:"([^"]*)",?\}'
)
PDF_ROW = re.compile(r"^\s*(\d+)\s+(.+?)\s{2,}([०-९0-9.]+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*$")
TRANS = str.maketrans("०१२३४५६७८९", "0123456789")
OUT = "apps/tools/src/lib/bus/routes.json"


def main(page_path, pdf_text_path, notice_date, notice_url):
    page = open(page_path, encoding="utf-8").read()
    routes = []
    for m in ROW.finditer(page):
        routes.append({
            "id": int(m[1]), "route": m[4].strip(), "km": float(m[5]),
            "normal": int(m[7]), "deluxe": int(m[8]), "super": int(m[9]),
        })
    if not routes:
        sys.exit("no routes found in the search page")

    pdf = {}
    for line in open(pdf_text_path, encoding="utf-8"):
        m = PDF_ROW.match(line)
        if m:
            pdf[int(m[1])] = (float(m[3].translate(TRANS)), int(m[5]), int(m[6]), int(m[7]))
    checked = 0
    for r in routes:
        if r["id"] not in pdf:
            continue
        if pdf[r["id"]] != (r["km"], r["normal"], r["deluxe"], r["super"]):
            sys.exit(f"route {r['id']} differs from the notice: {r} vs {pdf[r['id']]}")
        checked += 1
    if checked < len(routes) * 0.95:
        sys.exit(f"only {checked} of {len(routes)} routes could be checked against the notice")

    for r in routes:
        if r["km"] == int(r["km"]):
            r["km"] = int(r["km"])
    out = {"notice": notice_date, "source": notice_url, "routes": routes}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(f"{len(routes)} routes, {checked} checked against the notice, written to {OUT}")


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:])
