"""Checks that every constitution question quotes the article it cites
(.arch/0010, D8), against the Law Commission's English edition.

    python3 tools/loksewa/source.py [--pdf constitution-en.pdf]

Without --pdf it downloads the PDF. Either way the file must have the pinned
sha256, so a changed source is noticed; the text is never kept. Needs
poppler-utils (pdftotext).

An article starts on a line "N.  Title: ..." where N is the next article's
number, so a numbered list inside an article (or a schedule) is never taken
for one. Unless all 308 articles are found, in 35 Parts, nothing is checked.
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

QUESTIONS = Path(__file__).resolve().parents[2] / "apps/tools/content/loksewa/questions"
URL = "https://giwmscdnone.gov.np/media/files/Constitution%20of%20Nepal%20(2nd%20amd.%20English)_xf33zb3.pdf"
SHA256 = "13e93bd7caf254c49229b09bf8b3a9ca8f7d4d8a2c5cc1c077150f553cab2176"
ARTICLES, PARTS = 308, 35
PART = re.compile(r"^\s*Part\s*-\s*(\d{1,2})\s*$")
PAGE_NUMBER = re.compile(r"^\s{20,}\d{1,3}\s*$")
# The site's address under each page, and the footnotes that mark an amended
# clause: "<star> Amended by the First Amendment."
FOOTER = "www.lawcommission.gov.np"
FOOTNOTE = re.compile(r"^(Amended|Inserted) by the \w+ Amendment\.$")
# The footnotes' stars, private-use glyphs of the PDF's font.
GLYPHS = re.compile("[\ue000-\uf8ff]")


def normalise(text):
    """One line, without glyphs; a line's last hyphen goes on without a space."""
    return " ".join(re.sub(r"-\s*\n\s*", "-", GLYPHS.sub("", text)).split())


def articles(text):
    """{number: (part, text)} of articles 1 to 308."""
    found, part = {}, 0
    lines = None
    for line in text.splitlines():
        line = GLYPHS.sub("", line)
        m = PART.match(line)
        if m and int(m[1]) == part + 1:
            part += 1
            continue
        n = len(found) + 1
        m = re.match(rf"^\s*{n}\.\s+(\S.*)$", line) if n <= ARTICLES else None
        if m and part:
            lines = [m[1]]
            found[n] = (part, lines)
        elif lines is not None and line.strip():
            if n > ARTICLES:  # the schedules follow article 308's one line
                break
            bare = line.strip()
            if not PAGE_NUMBER.match(line) and bare != FOOTER and not FOOTNOTE.match(bare):
                lines.append(bare)
    return {n: (p, normalise("\n".join(ls))) for n, (p, ls) in found.items()}


def problems(questions, texts):
    out = []
    for q in questions:
        source = q.get("source") or {}
        if source.get("doc") != "constitution":
            continue
        _, text = texts.get(source.get("article"), (0, ""))
        quote = normalise(source.get("quote") or "")
        if not quote or quote not in text:
            out.append(f"question {q['n']}: the quote is not in article {source.get('article')}: {quote!r}")
    return out


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--pdf")
    pdf = args.parse_args().pdf
    with tempfile.TemporaryDirectory() as tmp:
        if not pdf:
            pdf = f"{tmp}/constitution.pdf"
            subprocess.run(["curl", "-sfL", "--max-time", "60", "--retry", "3", "--retry-all-errors", "-o", pdf, URL], check=True)
        got = hashlib.sha256(Path(pdf).read_bytes()).hexdigest()
        if got != SHA256:
            sys.exit(f"the PDF's sha256 is {got}, not {SHA256}: read the new edition, then update SHA256")
        text = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    texts = articles(text)
    if len(texts) != ARTICLES or len({p for p, _ in texts.values()}) != PARTS:
        sys.exit(f"found {len(texts)} articles, not {ARTICLES} in {PARTS} parts")
    questions = [q for f in sorted(QUESTIONS.glob("*.json")) for q in json.loads(f.read_text(encoding="utf-8"))]
    bad = problems(questions, texts)
    print("\n".join(bad) or f"every quote is in its article ({len(questions)} questions read)")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
