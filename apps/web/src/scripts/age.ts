/**
 * The age calculator (views/AgeView.astro). It shows the forms, fetches
 * range.json at once (answering is this page's only job), and answers the
 * sample dates, then every keystroke.
 * The arithmetic is @patro/core's age.ts, where it is tested.
 */
import {
  bsSpan,
  convertBSInput,
  formatADDate,
  formatBSDate,
  isProvisional,
  nextBirthday,
  numeral,
  todayBS,
  weekdayName,
  weekdayOf,
  type BSDate,
  type Locale,
  type RangeFile,
} from "@patro/core";
import { BASE, dictionary } from "../lib/i18n";

const root = document.querySelector<HTMLElement>("[data-age]");
const lang = (document.documentElement.lang === "en" ? "en" : "ne") as Locale;
const t = dictionary[lang];

let rangePromise: Promise<RangeFile> | undefined;
const loadRange = () => (rangePromise ??= fetch(`${BASE}/data/range.json`).then((r) => r.json() as Promise<RangeFile>));

if (root) {
  root.hidden = false;
  for (const form of root.querySelectorAll<HTMLFormElement>("form")) {
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("input", () => void answer(form));
    void answer(form);
  }
}

async function answer(form: HTMLFormElement): Promise<void> {
  const range = await loadRange();
  const out = form.querySelector("output") as HTMLOutputElement;
  const data = new FormData(form);
  const read = (prefix: string) => {
    const result = convertBSInput(
      range,
      String(data.get(`${prefix}year`)),
      Number(data.get(`${prefix}month`)),
      String(data.get(`${prefix}day`)),
    );
    if (result.ok) return result;
    if (result.error === "day-too-large") {
      const month = (lang === "en" ? range.month_names.en : range.month_names.ne)[Number(data.get(`${prefix}month`)) - 1];
      return t.dayTooLarge(month, numeral(result.days, lang));
    }
    return result.error === "out-of-range"
      ? t.outOfRange(numeral(range.first_year, lang), numeral(range.last_year, lang))
      : t.notANumber;
  };

  if (form.dataset.mode === "age") {
    const birth = read("");
    if (typeof birth === "string") return show(out, [], birth);
    const today = todayBS(range) as BSDate;
    const span = bsSpan(range, birth.bs, today);
    if (!span) return show(out, [], t.afterToday);
    const next = nextBirthday(range, birth.bs, today);
    const lines = [
      t.bornOn(formatADDate(birth.ad, lang), weekdayName(weekdayOf(birth.ad), lang)),
      t.totalDays(numeral(span.totalDays, lang)),
    ];
    if (next) {
      const when = next.days === 0 ? t.today : next.days === 1 ? t.tomorrow : t.inDays(numeral(next.days, lang));
      lines.push(t.nextBirthday(formatBSDate(range, next.bs, lang), when));
      if (isProvisional(range, next.bs.year)) lines.push(t.provisional);
    }
    return show(out, [spanText(span), ...lines]);
  }

  const from = read("from-");
  const to = read("to-");
  if (typeof from === "string") return show(out, [], from);
  if (typeof to === "string") return show(out, [], to);
  // Either order: the span is the same.
  const later = from.ad <= to.ad;
  const span = bsSpan(range, later ? from.bs : to.bs, later ? to.bs : from.bs);
  if (!span) return show(out, [], t.outOfRange(numeral(range.first_year, lang), numeral(range.last_year, lang)));
  const lines = [spanText(span), t.totalDays(numeral(span.totalDays, lang))];
  if ([from, to].some(({ bs }) => isProvisional(range, bs.year))) lines.push(t.provisional);
  show(out, lines);
}

function spanText(span: { years: number; months: number; days: number }): string {
  return t.span(numeral(span.years, lang), numeral(span.months, lang), numeral(span.days, lang));
}

/** The first line is the answer; the rest are the details under it. */
function show(out: HTMLOutputElement, lines: string[], error?: string): void {
  if (error !== undefined) {
    const span = document.createElement("span");
    span.className = "error";
    span.textContent = error;
    return out.replaceChildren(span);
  }
  out.replaceChildren(
    ...lines.map((line, i) => {
      const el = document.createElement(i === 0 ? "span" : "div");
      if (i === 0) el.className = "answer";
      el.textContent = line;
      return el;
    }),
  );
}
