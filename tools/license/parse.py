"""Read one of DoTM's written driving-test question collections.

The Department of Transport Management publishes, for each licence
category, a collection of objective questions in a table: the question's
number, its text with four options (A)-(D), and a tick (√) in one of four
answer columns. This reads that table from the PDF:

- words and their positions come from `pdftotext -bbox-layout`;
- the table's rules come from the page drawn at 72 dpi (a pixel is a point):
  its horizontal rules bound each question's row, its last five vertical
  rules bound the four answer columns;
- a row cut by the end of a page continues above the next page's first
  numbered row.

A question whose four options or single tick cannot be read is returned as a
problem, never guessed.
"""
import html
import re
import subprocess

WORD = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>')
PAGE = re.compile(r"<page [^>]*>(.*?)</page>", re.S)
IMAGE = re.compile(r'<image top="(\d+)" left="(\d+)" width="(\d+)" height="(\d+)" src="([^"]+)"/>')
NUMBER = re.compile(r"\d{1,3}\.?")
MARKER = re.compile(r"(\([A-Da-d]\)\.?)")
TICK = "√"
HEADINGS = ("Q.N", "Question", "Correct")
# Some letters of the B collection are Cyrillic look-alikes: "(а)" is not "(a)".
LATIN = str.maketrans("аАсСеЕоОрРхХіІуВМНКТ", "aAcCeEoOpPxXiIyBMHKT")


def lines_of(words):
    """Words grouped into lines (baselines within 3 pt), top to bottom."""
    lines = []
    for x, y, w in sorted(words, key=lambda t: (t[1], t[0])):
        if lines and abs(lines[-1][0] - y) < 3:
            lines[-1][1].append((x, w))
        else:
            lines.append([y, [(x, w)]])
    return [(y, " ".join(w for _, w in sorted(ws))) for y, ws in lines]


def joined(lines):
    """Lines as one text. A line that ends in a hyphen was wrapped inside a
    word ("T-" / "junction"), so the next goes on without a space."""
    out = ""
    for line in lines:
        if not line:
            continue
        out += line if not out or (out.endswith("-") and out[-2:-1].isalnum()) else " " + line
    return out


def page_image(pdf, page):
    """The page drawn in gray at 72 dpi: (width, height, pixels)."""
    pgm = subprocess.run(["pdftoppm", "-gray", "-r", "72", "-f", str(page), "-l", str(page), pdf],
                         capture_output=True, check=True).stdout
    head = pgm.split(b"\n", 3)  # P5, size, maxval, pixels
    w, h = map(int, head[1].split())
    return w, h, head[3]


def runs(values):
    """The first of each run of neighbouring values."""
    found = []
    for v in values:
        if not found or v - found[-1] > 2:
            found.append(v)
    return found


def horizontal_rules(image):
    """The y of each rule that crosses most of the table's width."""
    w, h, px = image
    span = range(90, 500)
    return runs([y for y in range(h) if sum(1 for x in span if px[y * w + x] < 128) > 0.8 * len(span)])


def answer_columns(image):
    """The four answer columns as (left, right), from the table's last five vertical rules."""
    w, h, px = image
    ys = range(int(h * 0.15), int(h * 0.85))
    xs = runs([x for x in range(360, w) if sum(1 for y in ys if px[y * w + x] < 128) > 0.5 * len(ys)])
    if len(xs) < 5:
        return None
    xs = xs[-5:]
    return [(xs[i], xs[i + 1]) for i in range(4)]


def rows(pdf, fixes=None):
    """Each numbered row of the table: {n, page, top, bottom, text, ticks, columns}.

    `text` is the row's words left of the answer columns, `ticks` the x of
    each tick in the row. Works for any language edition.

    `fixes` maps a question's number to (old, new) text replacements for
    misprints in the source. They are made as the row is read, before it is
    judged complete or running over a page break, and each must be found.
    """
    xml = subprocess.run(["pdftotext", "-bbox-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    pending = {(n, old): new for n, pairs in (fixes or {}).items() for old, new in pairs}

    def mend(row):
        row["text"] = row["text"].translate(LATIN)
        for (n, old), new in list(pending.items()):
            if n == row["n"] and old in row["text"]:
                row["text"] = row["text"].replace(old, new)
                del pending[(n, old)]

    found, columns, open_row = [], None, None
    for page, body in enumerate(PAGE.findall(xml), 1):
        words = [(float(x), float(y), html.unescape(w)) for x, y, _, _, w in WORD.findall(body)]
        candidates = [t for t in words if 70 < t[0] < 112 and NUMBER.fullmatch(t[2])]
        if not candidates:
            continue
        image = page_image(pdf, page)
        columns = answer_columns(image) or columns
        if not columns:
            continue
        rules = horizontal_rules(image)
        # A question's number sits in the table, below its "Q.No." heading, and
        # questions are numbered 1, 2, 3...: a number above the
        # table or far out of turn (a section's, the instructions table's) is not one.
        header = min((y for x, y, w in words if x < 112 and w.startswith(("Q.N", "प्र."))), default=None)
        numbers, last = [], found[-1]["n"] if found else 0
        for t in sorted(candidates, key=lambda t: t[1]):
            n = int(t[2].rstrip("."))
            if header is not None and t[1] > header and last < n <= last + 5:
                numbers.append(t)
                last = n
        if not numbers:
            continue
        text = [t for t in words if 100 <= t[0] < columns[0][0] - 2 and t[2] != TICK and t not in numbers]
        lines = [(y, line) for y, line in lines_of(text) if not line.startswith(HEADINGS)]
        ticks = [(x, y) for x, y, w in words if w == TICK]
        bounds = []
        for _, y, w in sorted(numbers, key=lambda t: t[1]):
            above = [r for r in rules if r <= y + 4]
            below = [r for r in rules if r > y + 4]
            bounds.append((int(w.rstrip(".")), above[-1] if above else 0, below[0] if below else 10_000))
        if open_row:
            open_row["text"] = joined([open_row["text"], *(line for y, line in lines if y <= bounds[0][1])])
            open_row["ticks"] += [x for x, y in ticks if y <= bounds[0][1]]
            mend(open_row)
            open_row = None
        for n, top, bottom in bounds:
            row = {
                "n": n, "page": page, "top": top, "bottom": bottom, "columns": columns,
                "text": joined(line for y, line in lines if top < y <= bottom),
                "ticks": [x for x, y in ticks if top < y <= bottom],
            }
            mend(row)
            found.append(row)
        # The page's last row goes on over the page break when its options
        # or its tick are not all here.
        last = found[-1]
        open_row = last if len(split(last["text"])[1]) < 4 or not last["ticks"] else None
    if pending:
        raise ValueError(f"fixes not found: {sorted(pending)}")
    return found


def answer(row):
    """The column (0-3) of the row's single tick, or None."""
    if len(row["ticks"]) != 1:
        return None
    x = row["ticks"][0] + 3
    return next((i for i, (a, b) in enumerate(row["columns"]) if a <= x <= b), None)


def split(text):
    """The question and its options A-D. A marker counts only in its turn, so
    an option such as "(C) Both (A) and (B)" keeps its words."""
    question, options, current = [], {}, None
    for part in MARKER.split(text):
        m = re.fullmatch(r"\(([A-Da-d])\)\.?", part.strip())
        if m and len(options) < 4 and m[1].upper() == "ABCD"[len(options)]:
            current = m[1].upper()
            options[current] = ""
        elif current:
            options[current] += part
        else:
            question.append(part)
    return " ".join(" ".join(question).split()), {k: " ".join(v.split()) for k, v in options.items()}


def question(row):
    """A question from an English row, or None if any part is missing."""
    q, options = split(row["text"])
    a = answer(row)
    if not q or sorted(options) != list("ABCD") or not all(options.values()) or a is None:
        return None
    return {"n": row["n"], "q": q, "options": [options[k] for k in "ABCD"], "answer": a}


def images(pdf, out_dir):
    """Each picture on each page: [(page, top, bottom, left, png)].

    The picture is drawn from the page itself, at 3x, rather than taken out of
    the PDF: a taken-out picture loses its transparency mask, and its clear
    parts turn black.
    """
    subprocess.run(["pdftohtml", "-xml", "-zoom", "1", "-q", pdf, f"{out_dir}/img"], check=True, capture_output=True)
    xml = open(f"{out_dir}/img.xml", encoding="utf-8", errors="replace").read()
    found = []
    for number, body in re.findall(r'<page number="(\d+)"[^>]*>(.*?)</page>', xml, re.S):
        for k, (top, left, width, height, _) in enumerate(IMAGE.findall(body)):
            png = f"{out_dir}/p{number}-{k}"
            subprocess.run(["pdftoppm", "-png", "-r", "216", "-f", number, "-l", number, "-singlefile",
                            "-x", str(int(left) * 3), "-y", str(int(top) * 3), "-W", str(int(width) * 3), "-H", str(int(height) * 3),
                            pdf, png], check=True)
            found.append((int(number), int(top), int(top) + int(height), int(left), png + ".png"))
    return found
