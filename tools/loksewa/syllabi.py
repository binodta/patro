"""Tells whether a commission has changed a syllabus an exam here follows
(.arch/0010, D3). Run it monthly:

    python3 tools/loksewa/syllabi.py

For each exam file it downloads the syllabus PDF and compares its sha256
with the recorded one. For a PSC course it also asks PSC's API whether the
course still lists that file: PSC replaces files without changing the
course's upload date. Nothing is written; a change means reading the new
syllabus and updating the exam by hand.
"""
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

EXAMS = Path(__file__).resolve().parents[2] / "apps/tools/content/loksewa/exams"
API = "https://psc.gov.np/front/course?page={}"


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=60) as r:
        return r.read()


def courses():
    """{id: course} of every syllabus PSC lists."""
    out, page, last = {}, 1, 1
    while page <= last:
        body = json.loads(get(API.format(page)))
        found = listing(body)
        last = found["last_page"]
        out.update({c["id"]: c for c in found["data"]})
        page += 1
    return out


def listing(body):
    """The page of results, wherever the API nests it."""
    if isinstance(body, dict):
        if "last_page" in body and "data" in body:
            return body
        for value in body.values():
            found = listing(value)
            if found:
                return found
    return None


def changes(exam, sha256, listed):
    """What differs from the exam file; `listed` is PSC's course, if it has one."""
    syllabus = exam["syllabus"]
    out = []
    if sha256 != syllabus["sha256"]:
        out.append(f"the PDF's sha256 is now {sha256}")
    if "pscCourse" in syllabus:
        urls = [f["location"] for f in (listed or {}).get("files", [])]
        if syllabus["pdf"] not in urls:
            out.append(f"PSC's course {syllabus['pscCourse']} now lists {urls or 'no files'}")
    return out


def main():
    exams = [json.loads(f.read_text(encoding="utf-8")) for f in sorted(EXAMS.glob("*.json"))]
    listed = courses()
    changed = False
    for exam in exams:
        try:
            sha256 = hashlib.sha256(get(exam["syllabus"]["pdf"])).hexdigest()
        except OSError as e:
            sha256 = f"unreadable ({e})"
        found = changes(exam, sha256, listed.get(exam["syllabus"].get("pscCourse")))
        changed = changed or bool(found)
        print(f"{exam['slug']}: {'; '.join(found) or 'unchanged'}")
    sys.exit(1 if changed else 0)


if __name__ == "__main__":
    main()
