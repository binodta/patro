/**
 * The homepage converter (components/Converter.astro). It reveals the form,
 * fetches range.json the first time the form is touched, and answers on every
 * keystroke. The rules live in @patro/core's convert.ts, where they are tested.
 */
import {
  bsPath,
  convertADInput,
  convertBSInput,
  formatADDate,
  formatBSDate,
  isProvisional,
  numeral,
  weekdayName,
  weekdayOf,
  type BSDate,
  type Locale,
  type RangeFile,
} from "@patro/core";
import { BASE, dictionary, prefix } from "../lib/i18n";

const section = document.querySelector<HTMLElement>("[data-converter]");
const lang = (document.documentElement.lang === "en" ? "en" : "ne") as Locale;
const t = dictionary[lang];
const pagePrefix = prefix(lang);

let rangePromise: Promise<RangeFile> | undefined;
const loadRange = () => (rangePromise ??= fetch(`${BASE}/data/range.json`).then((r) => r.json() as Promise<RangeFile>));

if (section) {
  section.hidden = false;
  for (const form of section.querySelectorAll<HTMLFormElement>("form")) {
    // Enter opens the answer's day page rather than reloading the homepage.
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      form.querySelector<HTMLAnchorElement>("output a")?.click();
    });
    form.addEventListener("input", () => void answer(form));
    form.addEventListener("focusin", () => void loadRange(), { once: true });
  }
}

async function answer(form: HTMLFormElement): Promise<void> {
  const range = await loadRange();
  const out = form.querySelector("output") as HTMLOutputElement;
  const data = new FormData(form);
  if (form.dataset.mode === "bs") {
    const result = convertBSInput(range, String(data.get("year")), Number(data.get("month")), String(data.get("day")));
    if (result.ok) return show(range, out, formatADDate(result.ad, lang), result.ad, result.bs);
    if (result.error === "day-too-large") {
      const month = (lang === "en" ? range.month_names.en : range.month_names.ne)[Number(data.get("month")) - 1];
      return error(out, t.dayTooLarge(month, numeral(result.days, lang)));
    }
    return error(out, result.error === "out-of-range" ? outOfRange(range) : t.notANumber);
  }
  const ad = String(data.get("ad"));
  if (!ad) return error(out, "");
  const result = convertADInput(range, ad);
  if (result.ok) return show(range, out, formatBSDate(range, result.bs, lang), result.ad, result.bs);
  error(out, outOfRange(range));
}

function outOfRange(range: RangeFile): string {
  return t.outOfRange(numeral(range.first_year, lang), numeral(range.last_year, lang));
}

/** Writes the answer, its weekday, and a link to the day's page; a projected year says so. */
function show(range: RangeFile, out: HTMLOutputElement, text: string, ad: string, bs: BSDate): void {
  const answer = document.createElement("span");
  answer.className = "answer";
  answer.textContent = `${text}, ${weekdayName(weekdayOf(ad), lang)}`;
  const link = document.createElement("a");
  const from = Number(section?.dataset.dayFrom);
  const to = Number(section?.dataset.dayTo);
  // Days outside the pre-rendered window link to their month instead.
  link.href = pagePrefix + (bs.year >= from && bs.year <= to ? bsPath(bs) : bsPath(bs).slice(0, 8));
  link.textContent = t.openDay;
  const note = document.createElement("div");
  note.className = "note";
  note.textContent = isProvisional(range, bs.year) ? t.provisional : "";
  out.replaceChildren(answer, document.createElement("br"), link, note);
}

function error(out: HTMLOutputElement, text: string): void {
  const span = document.createElement("span");
  span.className = "error";
  span.textContent = text;
  out.replaceChildren(span);
}
