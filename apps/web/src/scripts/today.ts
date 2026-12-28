/**
 * Keeps a cached homepage honest (.arch/0001 §3a).
 *
 * The page is rebuilt every day just after Nepal midnight, but a reader can
 * hold yesterday's copy. Countdowns are always recomputed from the reader's
 * Nepal day. When the page itself is from another day, the hero is rewritten
 * from public/data, the same generated files every client reads, and the
 * month grid's today mark moves if today is still in the shown month.
 */
import {
  isRedDay,
  daysBetween,
  eventFor,
  formatADDate,
  nepalDay,
  nepalSambatLine,
  numeral,
  tibetanLine,
  tibetanNames,
  toBS,
  weekdayName,
  weekdayOf,
  type EventsFile,
  type Locale,
  type RangeFile,
} from "@patro/core";
import { BASE, dictionary, holidayNote } from "../lib/i18n";

const lang = (document.documentElement.lang === "en" ? "en" : "ne") as Locale;
const t = dictionary[lang];
const day = nepalDay(Date.now());

for (const el of document.querySelectorAll<HTMLElement>("[data-countdown]")) {
  const n = daysBetween(day, el.dataset.countdown as string);
  if (n < 0) {
    (el.closest("li") ?? el).remove();
    continue;
  }
  el.textContent = n === 0 ? t.today : n === 1 ? t.tomorrow : t.inDays(numeral(n, lang));
}

// A festival page's big countdown: the number alone, or today / tomorrow.
for (const el of document.querySelectorAll<HTMLElement>("[data-days-left]")) {
  const n = daysBetween(day, el.dataset.daysLeft as string);
  if (n < 0) {
    el.remove();
    continue;
  }
  const count = el.querySelector<HTMLElement>("[data-n]");
  if (!count) continue;
  count.textContent = n > 1 ? numeral(n, lang) : n === 1 ? t.tomorrow : t.today;
  el.querySelector<HTMLElement>("[data-unit]")!.hidden = n <= 1;
}

if (document.documentElement.dataset.builtDay !== day) {
  // Text that names the build day (the home page's first question) would be
  // wrong now; the hero is corrected, the rest is hidden.
  for (const el of document.querySelectorAll<HTMLElement>("[data-built-day-only]")) el.hidden = true;
  correctHero().catch(hideStaleDate);
}

/** The hero's sunrise and sunset, for today in the reader's city (scripts/sun.ts, loaded only now). */
function redrawSun(hero: HTMLElement): void {
  for (const el of hero.querySelectorAll<HTMLElement>("[data-sun]")) el.dataset.day = day;
  import("./sun").then((m) => m.paintSun(true));
}

/** With no data to correct it, another day's date must not stand as today's. */
function hideStaleDate(): void {
  const hero = document.querySelector<HTMLElement>("[data-live]");
  if (!hero) return;
  for (const el of hero.querySelectorAll<HTMLElement>("[data-field]")) el.textContent = "";
  const set = (field: string, text: string) => ((hero.querySelector(`[data-field="${field}"]`) as HTMLElement).textContent = text);
  set("weekday", weekdayName(weekdayOf(day), lang));
  set("ad", formatADDate(day, lang));
  set("label", t.todayFailed);
  set("festival", t.todayFailed);
  redrawSun(hero);
  document.querySelector('[aria-current="date"]')?.classList.remove("today");
  document.querySelector('[aria-current="date"]')?.removeAttribute("aria-current");
}

async function correctHero(): Promise<void> {
  const hero = document.querySelector<HTMLElement>("[data-live]");
  if (!hero) return;
  const range = (await (await fetch(`${BASE}/data/range.json`)).json()) as RangeFile;
  const bs = toBS(range, day);
  if (!bs) return;
  const events = await fetch(`${BASE}/data/events/${bs.year}.json`)
    .then((r) => (r.ok ? (r.json() as Promise<EventsFile>) : undefined))
    .catch(() => undefined);
  const event = eventFor(events, bs);
  const weekday = weekdayOf(day);
  const set = (field: string, text: string) => {
    for (const el of hero.querySelectorAll<HTMLElement>(`[data-field="${field}"]`)) el.textContent = text;
  };
  const names = lang === "en" ? range.month_names.en : range.month_names.ne;
  set("day", numeral(bs.day, lang));
  hero.querySelector('[data-field="day"]')?.classList.toggle("red", isRedDay(event, weekday));
  set("month", `${names[bs.month - 1]} ${numeral(bs.year, lang)}`);
  set("weekday", weekdayName(weekday, lang));
  set("label", `${names[bs.month - 1]} ${numeral(bs.day, lang)}, ${numeral(bs.year, lang)}, ${weekdayName(weekday, lang)}`);
  set("tithi", event.tithi ?? "");
  set("ad", formatADDate(day, lang));
  set("festival", event.festival ?? "");
  set("holiday", holidayNote(event, weekday, events, lang));
  hero.querySelector('[data-field="holiday"]')?.classList.toggle("red", event.holiday === true);
  set("ns", nepalSambatLine(event, lang));
  set("tibetan", tibetanLine(event, lang, true));
  set("tibetan-names", tibetanNames(event, events, lang));
  redrawSun(hero);

  // Move the grid's today mark when today is still in the month on the page.
  const old = document.querySelector('[aria-current="date"]');
  const cells = old?.parentElement?.querySelectorAll(".cell");
  const builtBS = toBS(range, document.documentElement.dataset.builtDay ?? "");
  if (old && cells && builtBS && builtBS.year === bs.year && builtBS.month === bs.month) {
    old.removeAttribute("aria-current");
    old.classList.remove("today");
    const cell = cells[bs.day - 1];
    cell?.setAttribute("aria-current", "date");
    cell?.classList.add("today");
  }
}
