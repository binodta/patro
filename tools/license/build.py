#!/usr/bin/env python3
"""Build /license's question banks from DoTM's written-test collections.

The Department of Transport Management publishes, for each licence category,
the collection that every written test is drawn from (dotm.gov.np, "लिखित
परीक्षाका प्रश्नहरू"), in English and in Nepali. This reads the English
edition's questions and answers (`parse.py`), checks every answer against
the Nepali edition's tick, cuts out the traffic signs, and writes one bank
per category. The Nepali edition's text is not used: its font maps some
letters wrongly (व reads as ि).

Nothing is written unless, for each category:
- all 500 questions are read, with four options and one tick each;
- each section starts where the PDF's own section heading puts it, and holds
  DoTM's stated pool (130, 90, 80, 30, 60, 110);
- the Nepali edition ticks the same option as the English one, or the
  question is in REVIEW, whose recorded ticks must match both PDFs;
- every picture on a question page belongs to exactly one question.
The output is built in a staging folder and moved into place only then, so
a failed run leaves the last good banks as they were.

Needs poppler-utils (pdftotext, pdftoppm, pdftohtml) and ImageMagick (convert).

Usage:
    python3 tools/license/build.py <dir with ak-en.pdf ak-ne.pdf b-en.pdf b-ne.pdf>
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
import parse  # noqa: E402

OUT = "apps/tools/public/license"
YEAR = "2082/83"
LETTERS = {"en": "ABCD", "ne": "कखगघ"}
# The exam, from "Instructions to offices" in each collection: 25 questions,
# 4 marks each, 30 minutes, 60 marks to pass.
EXAM = {"minutes": 30, "marks": 4, "pass": 60}
SECTIONS = [
    {"en": "Vehicle operation", "ne": "सवारी सञ्चालन", "pool": 130, "pick": 6},
    {"en": "Vehicle laws", "ne": "सवारी ऐन नियम", "pool": 90, "pick": 5},
    {"en": "Technical and mechanical", "ne": "प्राविधिक र यान्त्रिक", "pool": 80, "pick": 3},
    {"en": "Environmental pollution", "ne": "वातावरण प्रदूषण", "pool": 30, "pick": 2},
    {"en": "Accident awareness", "ne": "दुर्घटना सचेतना", "pool": 60, "pick": 3},
    {"en": "Traffic signs", "ne": "ट्राफिक चिन्ह", "pool": 110, "pick": 6},
]
# Words of the section headings and table headers, which no question holds.
STRAY = re.compile(r"Knowledge (of|regarding|Related|Regarding|on) (vehicle|Vehicle|traffic|Traffic|accident|Accident)|"
                   r"Technical and [Mm]echanical [Kk]nowledge|Conceptual [Kk]nowledge|Instructions to offices|"
                   r"Correct Answer|Mechanical Knowledge of Vehicles")
# A section's heading in the English edition, as "2. Knowledge of ...".
HEADING = re.compile(r"^\s*([1-6])\.\s+(Knowledge|Technical|Conceptual)\b")
CATEGORIES = {
    "ak": {
        "en": "Category A and K: motorcycle, scooter, moped",
        "ne": "क र ख वर्ग: मोटरसाइकल, स्कुटर, मोपेड",
        "page": "https://dotm.gov.np/content/112/written-test-questions-2082-83-for--ak--class/",
        "pdf": "https://giwmscdnone.gov.np/media/files/Category%20AK%202082-83%20English%20(1)_jfsw4vq.pdf",
        # Misprints in the source, each checked by hand against the PDF.
        "fixes": {
            307: [("(D) ) Nepal", "(D) Nepal")],  # a stray ")"
        },
    },
    "b": {
        "en": "Category B: car, jeep, van",
        "ne": "ग वर्ग: कार, जीप, भ्यान",
        "page": "https://dotm.gov.np/content/111/-b--written-examination-questions-for-class-2082-83/",
        "pdf": "https://giwmscdnone.gov.np/media/files/Category%20B%202082-83%20English%20(1)_4bgzjog.pdf",
        "fixes": {
            220: [("(г) None of the above", "(D) None of the above")],  # option D lettered "(г)"
            251: [("(C) None of the above", "(D) None of the above")],  # option D lettered "(C)" twice
        },
    },
}

# Where DoTM's two editions tick different options. "ticks" is what each
# edition ticks, as printed (the Nepali edition letters its options क-घ, and
# sometimes orders them differently); the build checks both against the PDFs.
# "answer" is the option followed, in the English edition's order, and "why",
# if any, is shown under the question.
REVIEW = {
    "ak": {
        178: {"ticks": ("D", "क"), "answer": 0, "why": {
            "en": "DoTM's English edition ticks (D) None of the above; its Nepali edition ticks the head of the Transport Management Office, which is (A) here. None of the above would mean no one approves such a change, so the Nepali edition's answer, (A), is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (D) माथिका कुनै पनि होइन, र नेपाली संस्करणले यातायात व्यवस्था कार्यालयका प्रमुख, अर्थात् यहाँको (A) लाई सही मानेका छन्। माथिका कुनै पनि होइन भन्दा यस्तो परिवर्तन कसैले स्वीकृत गर्नु नपर्ने हुन्छ, त्यसैले नेपाली संस्करणको उत्तर (A) राखिएको छ।"}},
        215: {"ticks": ("D", "ग"), "answer": 3, "why": {
            "en": "DoTM's English edition ticks (D) 60 marks; its Nepali edition ticks 70 marks. The collection's own foreword sets the pass mark at 60, so (D) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (D) ६० अङ्क, र नेपाली संस्करणले ७० अङ्कलाई सही मानेका छन्। प्रश्न सङ्ग्रहकै भूमिकामा उत्तीर्णाङ्क ६० भनिएकाले (D) राखिएको छ।"}},
        237: {"ticks": ("B", "घ"), "answer": 1, "why": {
            "en": "DoTM's English edition ticks (B) 12 volts; its Nepali edition ticks All of the above. A motorcycle battery is 12 volts, so (B) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (B) १२ भोल्ट, र नेपाली संस्करणले माथिका सबैलाई सही मानेका छन्। मोटरसाइकलको ब्याट्री १२ भोल्टको हुने भएकाले (B) राखिएको छ।"}},
        286: {"ticks": ("B", "ग"), "answer": 2, "why": {
            "en": "DoTM's English edition ticks (B) To charge the battery; its Nepali edition ticks controlling the motor's speed and torque, which is (C) here. A motor controller controls the motor's speed and torque, so (C) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (B) ब्याट्री चार्ज गर्ने, र नेपाली संस्करणले मोटरको गति र टर्क नियन्त्रण गर्ने, अर्थात् यहाँको (C) लाई सही मानेका छन्। मोटर कन्ट्रोलरले मोटरको गति र टर्क नियन्त्रण गर्ने भएकाले (C) राखिएको छ।"}},
        310: {"ticks": ("A", "ख"), "answer": 1, "why": {
            "en": "DoTM's English edition ticks (A) To increase speed; its Nepali edition ticks protection from excess current, which is (B) here. A fuse protects a circuit from excess current, so (B) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (A) गति बढाउने, र नेपाली संस्करणले अतिरिक्त करेन्टबाट सुरक्षा, अर्थात् यहाँको (B) लाई सही मानेका छन्। फ्युजले अतिरिक्त करेन्टबाट सुरक्षा दिने भएकाले (B) राखिएको छ।"}},
        322: {"ticks": ("D", "ग"), "answer": 3, "why": {
            "en": "DoTM's two editions give different options here. The English edition ticks (D) All of the above; the Nepali edition ticks its option for both the vehicle testing office and the Transport Management Office.",
            "ne": "यस प्रश्नमा विभागका दुई संस्करणका विकल्प फरक छन्। अङ्ग्रेजी संस्करणले (D) माथिका सबै, र नेपाली संस्करणले सवारी परीक्षण कार्यालय र यातायात व्यवस्था कार्यालय दुवैलाई सही मानेका छन्।"}},
        415: {"ticks": ("D", "क"), "answer": 0, "why": {
            "en": "DoTM's English edition ticks (D) Black; its Nepali edition ticks (A) Green. Direction boards on Nepal's highways are green, so (A) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (D) कालो, र नेपाली संस्करणले (A) हरियोलाई सही मानेका छन्। राजमार्गका दिशा सङ्केत बोर्ड हरिया हुने भएकाले (A) राखिएको छ।"}},
        # Not a disagreement: both mean keep left. The English edition ticks (C)
        # Keep left; the Nepali edition ticks ख, "बाँया च्याप" (keep to the left),
        # whose place the English edition gives to "Narrow Left Shoulder".
        454: {"ticks": ("C", "ख"), "answer": 2, "why": None},
    },
    "b": {
        151: {"ticks": ("C", "घ"), "answer": 2, "why": {
            "en": "DoTM's English edition ticks (C) Authorized officer; its Nepali edition ticks (D) Local government. A vehicle's colour, seats, engine and chassis are registered details, changed through the transport office, not the local government, so (C) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (C) अधिकार प्राप्त अधिकारी, र नेपाली संस्करणले (D) स्थानीय तहलाई सही मानेका छन्। सवारीको रङ, सिट, इन्जिन र चेसिस दर्ता विवरण हुन्, जुन स्थानीय तहबाट होइन यातायात कार्यालयबाट फेरिन्छन्, त्यसैले (C) राखिएको छ।"}},
        347: {"ticks": ("A", "ग"), "answer": 0, "why": {
            "en": "DoTM's English edition ticks (A) Radar gun; its Nepali edition ticks Both. Number-plate recognition reads plates, not speed, so (A) is followed.",
            "ne": "विभागको अङ्ग्रेजी संस्करणले (A) राडार गन, र नेपाली संस्करणले दुवैलाई सही मानेका छन्। नम्बर प्लेट पहिचान प्रणालीले गति नाप्दैन, त्यसैले (A) राखिएको छ।"}},
        # Not a disagreement: both editions tick No, which the Nepali edition prints third.
        379: {"ticks": ("B", "ग"), "answer": 1, "why": None},
    },
}


def section_starts(pdf):
    """The first question number after each section heading in the English edition."""
    lines = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout.split("\n")
    starts = {}
    for i, line in enumerate(lines):
        m = HEADING.match(line)
        if m and "...." not in line:  # not the table of contents
            for after in lines[i + 1:i + 25]:
                n = re.match(r"^\s*(\d{1,3})\.?(?:\s|$)", after)
                if n:
                    starts.setdefault(int(m[1]), int(n[1]))
                    break
    return [starts.get(i + 1) for i in range(len(SECTIONS))]


def section_of(n):
    end = 0
    for i, s in enumerate(SECTIONS):
        end += s["pool"]
        if n <= end:
            return i
    raise ValueError(f"question {n} is past the last section")


def signs(pdf, rows, tmp, out_dir, problems):
    """Each question's picture, saved once by its content: {n: file name}."""
    by_page = {}
    for r in rows:
        by_page.setdefault(r["page"], []).append(r)
    found = {}
    for page, top, bottom, left, path in parse.images(pdf, tmp):
        if page not in by_page or left > 300:
            continue  # the cover's emblem, or no question on the page
        middle = (top + bottom) / 2
        owners = [r["n"] for r in by_page[page] if r["top"] < middle <= r["bottom"]]
        if len(owners) != 1:
            problems.append(f"picture on page {page} at {top} belongs to {owners or 'no question'}")
            continue
        n = owners[0]
        if n in found:
            problems.append(f"question {n} has more than one picture")
            continue
        # A sign has few colours: a 128-colour palette keeps it as drawn at a
        # third of the size.
        subprocess.run(["convert", path, "-strip", "-colors", "128", f"PNG8:{path}"], check=True)
        data = open(path, "rb").read()
        name = hashlib.sha256(data).hexdigest()[:12] + ".png"
        with open(os.path.join(out_dir, name), "wb") as f:
            f.write(data)
        found[n] = name
    return found


def build(src, key, meta, out_dir):
    problems = []
    english = os.path.join(src, f"{key}-en.pdf")
    with tempfile.TemporaryDirectory() as tmp:
        rows = parse.rows(english, meta["fixes"])
        nepali = {r["n"]: parse.answer(r) for r in parse.rows(os.path.join(src, f"{key}-ne.pdf"))}
        pictures = signs(english, rows, tmp, out_dir, problems)
    expected, start = [], 1
    for s in SECTIONS:
        expected.append(start)
        start += s["pool"]
    starts = section_starts(english)
    if starts != expected:
        problems.append(f"sections start at {starts} in the PDF, not {expected}")
    questions = []
    for r in rows:
        q = parse.question(r)
        if q is None:
            problems.append(f"question {r['n']} not read: {r['text'][:70]}")
            continue
        # Words from outside the table (a section's heading, a page's title)
        # in a question mean a row was read across a boundary.
        stray = [t for t in [q["q"], *q["options"]] if STRAY.search(t)]
        if stray:
            problems.append(f"question {q['n']} holds text from outside its row: {stray[0][:70]}")
        n, review = q["n"], REVIEW[key].get(q["n"])
        ticks = (LETTERS["en"][q["answer"]], LETTERS["ne"][nepali[n]] if nepali.get(n) is not None else "?")
        if review:
            if review["ticks"] != ticks:
                problems.append(f"question {n}: REVIEW says the editions tick {review['ticks']}, the PDFs {ticks}")
            q["answer"] = review["answer"]
            if review["why"]:
                q["why"] = review["why"]
        elif nepali.get(n) != q["answer"]:
            problems.append(f"question {n}: English ticks {ticks[0]}, Nepali {ticks[1]}: add it to REVIEW")
        q["section"] = section_of(n)
        if n in pictures:
            q["image"] = pictures[n]
        questions.append(q)
    if sorted(q["n"] for q in questions) != list(range(1, 501)):
        problems.append(f"read {len(questions)} questions, not 1-500 once each")
    for i, s in enumerate(SECTIONS):
        held = sum(1 for q in questions if q["section"] == i)
        if held != s["pool"]:
            problems.append(f"section {i + 1} holds {held}, DoTM says {s['pool']}")
    return questions, problems


def main(src):
    # Built outside the site's public folder, so nothing half-made is ever served.
    stage = tempfile.mkdtemp(prefix="license-")
    try:
        publish(src, stage)
    finally:
        shutil.rmtree(stage, ignore_errors=True)


def publish(src, stage):
    os.makedirs(os.path.join(stage, "signs"))
    failed = False
    for key, meta in CATEGORIES.items():
        questions, problems = build(src, key, meta, os.path.join(stage, "signs"))
        for p in problems:
            print(f"{key}: {p}", file=sys.stderr)
        failed = failed or bool(problems)
        bank = {
            "id": key, "title": {"en": meta["en"], "ne": meta["ne"]},
            "source": {"publisher": "Department of Transport Management", "year": YEAR, "page": meta["page"], "pdf": meta["pdf"]},
            "exam": EXAM, "sections": SECTIONS,
            "questions": [
                {"id": f"{key}-{q['n']}", "n": q["n"], "section": q["section"], "q": q["q"],
                 "options": q["options"], "answer": q["answer"],
                 **({"image": q["image"]} if "image" in q else {}), **({"why": q["why"]} if "why" in q else {})}
                for q in sorted(questions, key=lambda q: q["n"])
            ],
        }
        with open(os.path.join(stage, f"{key}.json"), "w", encoding="utf-8") as f:
            json.dump(bank, f, ensure_ascii=False, separators=(",", ":"))
        print(f"{key}: {len(questions)} questions, {sum('image' in q for q in questions)} signs, {len(problems)} problems")
    if failed:
        sys.exit("nothing written")
    # Only this script's files: the folder also holds the page's share images.
    shutil.rmtree(os.path.join(OUT, "signs"), ignore_errors=True)
    shutil.move(os.path.join(stage, "signs"), os.path.join(OUT, "signs"))
    for key in CATEGORIES:
        shutil.move(os.path.join(stage, f"{key}.json"), os.path.join(OUT, f"{key}.json"))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
