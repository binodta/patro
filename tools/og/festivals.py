"""Draws each major festival's share image for the calendar's festival page
(apps/web/public/festivals/<slug>/og-<lang>.png, 1200 x 630), in the style of
the calendar's own og-<lang>.png: the festival and its coming year in the
display face, then its main day in BS and AD.

The images name a year, so run this again when a new year's festival data
comes in (data/festivals.json), and commit them:

    python3 -I tools/og/festivals.py <dir with NotoSansDevanagari-{Regular,Bold}.ttf, NotoSans-{Regular,Bold}.ttf>

The display face is Eczar ExtraBold from node_modules/@fontsource/eczar.
Needs Pillow with libraqm, which shapes Devanagari.
"""
import datetime
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont, features

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
OUT = ROOT / "apps/web/public/festivals"
EC = ROOT / "node_modules/@fontsource/eczar/files"

if not features.check("raqm"):
    sys.exit("Pillow needs libraqm to shape Devanagari")
fonts = pathlib.Path(sys.argv[1])

DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")
AD_MONTHS = {
    "ne": ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
    "en": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
}
WEEKDAYS = {
    "ne": ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहिबार", "शुक्रबार", "शनिबार"],
    "en": ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
}
RED, PAPER = (208, 32, 26), (250, 250, 248)

rng = json.loads((DATA / "range.json").read_text())
festivals = json.loads((DATA / "festivals.json").read_text())["festivals"]


def to_ad(year, month, day):
    """BS to AD from range.json's month starts: the same plain arithmetic every client does."""
    start = rng["years"][str(year)][month - 1]["start_ad"]
    return datetime.date.fromisoformat(start) + datetime.timedelta(days=day - 1)


def num(n, lang):
    return str(n).translate(DIGITS) if lang == "ne" else str(n)


def font(path, size):
    return ImageFont.truetype(str(path), size, layout_engine=ImageFont.Layout.RAQM)


def fit(draw, text, path, size, width):
    """The largest size up to `size` at which the text fits in `width`."""
    while size > 40:
        f = font(path, size)
        if draw.textlength(text, font=f) <= width:
            return f
        size -= 4
    return font(path, size)


today = datetime.date.today()
for f in festivals:
    years = sorted(int(y) for y in f["years"])
    # The year the page leads with: the next main day from today, else the latest.
    year = next((y for y in years if f["years"][str(y)][f["main"]] and to_ad(y, *f["years"][str(y)][f["main"]]) >= today), years[-1])
    month, day = f["years"][str(year)][f["main"]]
    ad = to_ad(year, month, day)
    for lang in ("ne", "en"):
        ne = lang == "ne"
        name = f[lang]
        part = f["parts"][f["main"]][lang]
        months = rng["month_names"][lang]
        bs = f"{months[month - 1]} {num(day, lang)}, {num(year, lang)}"
        adt = f"{num(ad.day, lang)} {AD_MONTHS[lang][ad.month - 1]} {num(ad.year, lang)}"
        wd = WEEKDAYS[lang][(ad.weekday() + 1) % 7]
        im = Image.new("RGB", (1200, 630), RED)
        d = ImageDraw.Draw(im)
        display = EC / ("eczar-devanagari-800-normal.woff" if ne else "eczar-latin-800-normal.woff")
        bold = fonts / ("NotoSansDevanagari-Bold.ttf" if ne else "NotoSans-Bold.ttf")
        regular = fonts / ("NotoSansDevanagari-Regular.ttf" if ne else "NotoSans-Regular.ttf")
        title = f"{name} {num(year, lang)}"
        big = fit(d, title, display, 150, 1024)
        top = d.textbbox((88, 0), title, font=big)
        # The title's ink sits 150 px from the top, whatever its size.
        d.text((88, 210 - top[3]), title, font=big, fill=PAPER)
        line1 = f"{part}: {bs}" if len(f["parts"]) > 1 and part != name else bs
        d.text((88, 290), line1, font=fit(d, line1, bold, 64, 1024), fill=PAPER)
        d.text((88, 384), f"{wd}, {adt}", font=font(regular, 44), fill=PAPER)
        foot = f"400bc.com/calendar{'' if ne else '/en'}/festivals/{f['slug']}"
        d.text((88, 532), foot, font=font(fonts / "NotoSans-Regular.ttf", 32), fill=PAPER)
        out = OUT / f["slug"]
        out.mkdir(parents=True, exist_ok=True)
        # Two colours and their edges: a small palette keeps each file small.
        im.quantize(colors=32).save(out / f"og-{lang}.png", optimize=True)
        print(out.relative_to(ROOT) / f"og-{lang}.png")
