/**
 * The desktop widget (.arch/0013): the day, and its month, from the data
 * bundled in the program. It never uses the network. "Today" is the Nepal
 * day, and turns over at Nepal's midnight.
 */
import {
  isRedDay,
  bsPath,
  dayView,
  dictionary,
  eventFor,
  formatADDate,
  formatBSDate,
  holidayNote,
  monthInfo,
  nepalDay,
  nepalSambatLine,
  nextHoliday,
  nextNepalMidnight,
  numeral,
  tibetanLine,
  tibetanNames,
  toBS,
  weekdayName,
  weekdayOf,
  type BSDate,
  type EventsFile,
  type RangeFile,
} from "@patro/core";
import rangeFile from "../../../data/range.json";
import { barIcon } from "./icon";
import { firstRun, loadSettings, saveSettings, type Settings } from "./settings";
import * as shell from "./shell";

const range = rangeFile as RangeFile;
const files = import.meta.glob<EventsFile>("../../../data/events/*.json", { eager: true, import: "default" });
const events = new Map(Object.values(files).map((file) => [file.year, file]));
const eventsFor = (year: number) => events.get(year);
const lastEventYear = Math.max(...events.keys());

const words = {
  ne: {
    menu: "सेटिङ", back: "फर्कनुहोस्", noDate: "आजको मिति यो संस्करणमा छैन। नयाँ संस्करण राख्नुहोस्।",
    lang: "भाषा", ne: "नेपाली", en: "English",
    size: "आकार", day: "दिन मात्र", month: "महिनासहित",
    place: "ठाउँ", bar: "माथिको बारमा", show: "महिना हेर्नुहोस्", desktop: "डेस्कटपमा", top: "सधैँ माथि",
    theme: "रङ", system: "सिस्टम", light: "उज्यालो", dark: "गाढा",
    startup: "कम्प्युटर खुल्दा आफैँ खोल्ने", open: "पात्रो खोल्नुहोस्", quit: "बन्द गर्नुहोस्",
  },
  en: {
    menu: "Settings", back: "Back", noDate: "This version does not hold today's date. Install a newer one.",
    lang: "Language", ne: "नेपाली", en: "English",
    size: "Size", day: "Day only", month: "With month",
    place: "Position", bar: "In the top bar", show: "Show the month", desktop: "On desktop", top: "Always on top",
    theme: "Theme", system: "System", light: "Light", dark: "Dark",
    startup: "Start with the computer", open: "Open the calendar", quit: "Quit",
  },
};

const isFirstRun = firstRun();
const settings = loadSettings();
const card = document.querySelector<HTMLElement>("#card")!;
let today = toBS(range, nepalDay(Date.now()));
/** The day shown large, and the month in the grid. */
let selected = today;
let shown = today && { year: today.year, month: today.month };
let menuOpen = false;

const same = (a: BSDate | null, b: BSDate | null) => !!a && !!b && a.year === b.year && a.month === b.month && a.day === b.day;

type Child = Node | string | null | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value as EventListener);
    else if (value === true) el.setAttribute(key, "");
    else if (value !== false && value != null) el.setAttribute(key, String(value));
  }
  el.append(...children.filter((c): c is Node | string => c !== null && c !== false));
  return el;
}

function dayPart(day: BSDate) {
  const { lang } = settings;
  const t = dictionary[lang];
  const view = dayView(range, eventsFor, day)!;
  const info = monthInfo(range, day.year, day.month)!;
  const weekday = weekdayOf(view.ad);
  const red = isRedDay(view.event, weekday);
  const note = holidayNote(view.event, weekday, eventsFor(day.year), lang);
  const next = same(day, today) ? nextHoliday(range, eventsFor, view.ad) : null;
  return h(
    "section",
    { class: "day" },
    h("p", { class: red ? "numeral red" : "numeral" }, numeral(day.day, lang)),
    h(
      "div",
      { class: "facts" },
      h("h1", {}, `${lang === "en" ? info.nameEn : info.nameNe} ${numeral(day.year, lang)}`),
      h("p", {}, weekdayName(weekday, lang)),
      h("p", { class: "muted" }, formatADDate(view.ad, lang)),
      !!view.event.tithi && h("p", { lang: "ne" }, view.event.tithi),
    ),
    !!view.event.festival && h("p", { class: view.event.holiday ? "festival red" : "festival", lang: "ne" }, view.event.festival),
    !!note && h("p", { class: "wide muted" }, note),
    !!view.event.ns && h("p", { class: "wide muted" }, nepalSambatLine(view.event, lang)),
    !!view.event.tibetan &&
      h("p", { class: "wide muted" }, [tibetanLine(view.event, lang), tibetanNames(view.event, eventsFor(day.year), lang)].filter(Boolean).join(" · ")),
    info.provisional
      ? h("p", { class: "wide muted" }, t.provisional)
      : !eventsFor(day.year) && h("p", { class: "wide muted" }, t.noEvents(numeral(day.year, lang), day.year > lastEventYear)),
    !!next &&
      h(
        "p",
        { class: "next" },
        h("span", { lang: "ne" }, next.event.festival!),
        h("b", {}, next.inDays === 1 ? t.tomorrow : t.inDays(numeral(next.inDays, lang))),
      ),
  );
}

function monthPart(year: number, month: number) {
  const { lang } = settings;
  const t = dictionary[lang];
  const info = monthInfo(range, year, month)!;
  const step = (by: number) => {
    const at = year * 12 + month - 1 + by;
    return monthInfo(range, Math.floor(at / 12), (at % 12) + 1) && { year: Math.floor(at / 12), month: (at % 12) + 1 };
  };
  const arrow = (by: number, label: string, sign: string) => {
    const to = step(by);
    return h("button", { type: "button", "aria-label": label, title: label, disabled: !to, "data-key": label, onclick: () => to && ((shown = to), render()) }, sign);
  };
  const cells: Node[] = [];
  for (let d = 0; d < 7; d++) cells.push(h("span", { class: d === 6 ? "head red" : "head", "aria-hidden": "true" }, weekdayName(d, lang, true)));
  for (let i = 0; i < info.firstWeekday; i++) cells.push(h("span"));
  for (let day = 1; day <= info.days; day++) {
    const date = { year, month, day };
    const event = eventFor(eventsFor(year), date);
    const weekday = (info.firstWeekday + day - 1) % 7;
    const red = isRedDay(event, weekday);
    const label = [numeral(day, lang), weekdayName(weekday, lang), red && t.redDay, event.festival].filter(Boolean).join(", ");
    cells.push(
      h(
        "button",
        {
          type: "button",
          class: ["cell", red && "red", event.festival && "marked"].filter(Boolean).join(" "),
          "aria-label": label,
          "aria-current": same(date, today) && "date",
          "aria-pressed": same(date, selected) ? "true" : "false",
          "data-key": `day-${day}`,
          onclick: () => ((selected = date), render()),
        },
        numeral(day, lang),
      ),
    );
  }
  const away = !same(selected, today) || year !== today!.year || month !== today!.month;
  return h(
    "section",
    { class: "month" },
    h(
      "header",
      {},
      h("h2", {}, `${lang === "en" ? info.nameEn : info.nameNe} ${numeral(year, lang)}`),
      away && h("button", { type: "button", class: "back", "data-key": "today", onclick: goToday }, t.today),
      arrow(-1, t.prevMonth, "‹"),
      arrow(1, t.nextMonth, "›"),
    ),
    h("div", { class: "grid" }, ...cells),
  );
}

function menuPart() {
  const w = words[settings.lang];
  const choice = <K extends keyof Settings>(key: K, label: string, options: [Settings[K], string][]) =>
    h(
      "fieldset",
      {},
      h("legend", {}, label),
      ...options.map(([value, name]) =>
        h("label", {}, h("input", { type: "radio", name: key, "data-key": `${key}-${value}`, checked: settings[key] === value, onchange: () => change(key, value) }), h("span", {}, name)),
      ),
    );
  const startup = h("input", { type: "checkbox", onchange: () => shell.startWithComputer(startup.checked).catch(report) });
  shell.startsWithComputer().then((on) => (startup.checked = on), report);
  return h(
    "section",
    { class: "menu" },
    choice("size", w.size, [["day", w.day], ["month", w.month]]),
    choice("place", w.place, [...(shell.hasBar ? [["bar", w.bar] as [Settings["place"], string]] : []), ["desktop", w.desktop], ["top", w.top]]),
    choice("lang", w.lang, [["ne", w.ne], ["en", w.en]]),
    choice("theme", w.theme, [["system", w.system], ["light", w.light], ["dark", w.dark]]),
    h("label", { class: "startup" }, startup, w.startup),
    h(
      "div",
      { class: "actions" },
      h("button", { type: "button", class: "main", onclick: openCalendar }, w.open),
      h("button", { type: "button", onclick: () => shell.quit() }, w.quit),
    ),
  );
}

const report = (error: unknown) => console.error(error);

function openCalendar() {
  const base = `https://400bc.com/calendar${settings.lang === "en" ? "/en" : ""}`;
  // Only days with a page of their own (.arch/0001): the years with events.
  const page = selected && !same(selected, today) && eventsFor(selected.year) ? bsPath(selected) : "";
  shell.open(base + page).catch(report);
}

function change<K extends keyof Settings>(key: K, value: Settings[K]) {
  settings[key] = value;
  saveSettings(settings);
  if (key === "place") (settings.place === "bar" ? raise() : settle()).catch(report);
  if (key === "lang") drawBar().catch(report);
  if (key === "size") goToday();
  else render();
}

function goToday() {
  selected = today;
  shown = today && { year: today.year, month: today.month };
  render();
}

function render() {
  const w = words[settings.lang];
  const root = document.documentElement;
  root.lang = settings.lang;
  if (settings.theme === "system") delete root.dataset.theme;
  else root.dataset.theme = settings.theme;
  // The keyboard stays where it was, though every element is new.
  const key = (document.activeElement as HTMLElement | null)?.dataset.key;
  const label = menuOpen ? w.back : w.menu;
  card.replaceChildren(
    h(
      "button",
      { type: "button", class: "gear", "aria-label": label, title: label, "aria-expanded": String(menuOpen), "data-key": "menu", onclick: () => ((menuOpen = !menuOpen), render()) },
      menuOpen ? "×" : "⋯",
    ),
    ...(menuOpen
      ? [menuPart()]
      : selected && shown
        ? [dayPart(selected), ...(settings.size === "month" ? [monthPart(shown.year, shown.month)] : [])]
        : [h("p", { class: "nodate" }, w.noDate)]),
  );
  if (key) card.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
}

/** A new day: move to it, unless another day is being read. */
function checkDay() {
  const now = toBS(range, nepalDay(Date.now()));
  if (now ? same(now, today) : !today) return;
  const reading = selected && !same(selected, today);
  today = now;
  drawBar().catch(report);
  if (reading) render();
  else goToday();
}
// At Nepal's midnight, and each minute: a computer that slept through it
// does not run the timer on time.
const atMidnight = () => setTimeout(() => (checkDay(), atMidnight()), nextNepalMidnight(Date.now()) - Date.now() + 500);
atMidnight();
setInterval(checkDay, 60_000);
document.addEventListener("visibilitychange", () => document.hidden || checkDay());

// Dragged by anything that is not a control.
card.addEventListener("mousedown", (event) => {
  if (event.button === 0 && settings.place !== "bar" && !(event.target as Element).closest("button, label, input")) shell.drag().catch(report);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (menuOpen) {
    menuOpen = false;
    render();
  } else if (raised) settle().catch(report);
});
if (import.meta.env.PROD) document.addEventListener("contextmenu", (event) => event.preventDefault());

/** Over everything because the icon was clicked, until it loses the focus. */
let raised = false;
let settledAt = 0;

async function fit() {
  await shell.fit(card.offsetHeight);
  if (settings.place === "bar") await shell.besideBar(card.offsetHeight);
}
async function raise() {
  raised = true;
  await shell.level("top");
  await shell.show();
  await fit();
  await shell.focus();
}
/** Back to where the reader keeps it: away, on the desktop, or on top. */
async function settle() {
  raised = false;
  settledAt = Date.now();
  if (settings.place === "bar") {
    menuOpen = false;
    await shell.hide();
    goToday();
  } else {
    await shell.level(settings.place);
    await shell.show();
  }
}
async function drawBar() {
  if (!shell.hasBar) return;
  const { lang } = settings;
  const w = words[lang];
  const view = today && dayView(range, eventsFor, today);
  if (!today || !view) return shell.setBar({ icon: await barIcon("?", false), title: w.noDate, show: w.show, open: w.open, quit: w.quit });
  const weekday = weekdayOf(view.ad);
  await shell.setBar({
    icon: await barIcon(numeral(today.day, lang), isRedDay(view.event, weekday)),
    title: [`${formatBSDate(range, today, lang)}, ${weekdayName(weekday, lang)}`, view.event.tithi].filter(Boolean).join(" – "),
    show: w.show,
    open: w.open,
    quit: w.quit,
  });
}
shell.onBar((what) => {
  if (what === "quit") shell.quit().catch(report);
  else if (what === "open") openCalendar();
  else if (what === "show") raise().catch(report);
  // The click that took the focus away has already closed it.
  else if (raised) settle().catch(report);
  else if (Date.now() - settledAt > 400) raise().catch(report);
});
shell.onBlur(() => {
  if (raised) settle().catch(report);
});

new ResizeObserver(() => fit().catch(report)).observe(card);
render();
async function start() {
  await fit();
  if (settings.place !== "bar") return settle();
  // New here: show what the icon opens.
  if (isFirstRun) {
    saveSettings(settings);
    return raise();
  }
  // A desktop with no place for icons: never leave the reader with nothing.
  setTimeout(async () => (await shell.barShown()) || raise(), 10_000);
}
start().catch(report);
drawBar().catch(report);
