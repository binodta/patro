/**
 * /ics in the browser (.arch/0024): the reader's events, typed or picked in
 * BS, kept in localStorage, written out as one .ics file or a link.
 * Nothing here talks to a server but for the calendar's own data files.
 */
import {
  convertBSInput,
  formatADDate,
  formatBSDate,
  isProvisional,
  mergeEvents,
  monthInfo,
  MY_EVENTS_KEY,
  numeral,
  packEvents,
  LINK_MAX,
  parseIcs,
  readMyEvents,
  serializeMyEvents,
  toAD,
  todayBS,
  toBS,
  unpackEvents,
  weekdayName,
  weekdayOf,
  writeIcs,
  type BSDate,
  type EventsFile,
  type IcsEvent,
  type MyEvent,
  type RangeFile,
} from "@patro/core";
import { parseTypedBS } from "../../lib/ics/bsinput.ts";
import type { strings } from "./strings.ts";

type Locale = "ne" | "en";
interface Config {
  lang: Locale;
  months: string[][];
  shown: string[];
  holidayYears: number[];
  calendar: string;
  page: string;
  t: (typeof strings)["en"]["js"];
}

/** The share target's inbox (pwa/sw.js): a file shared to the installed app waits here. */
const INBOX = "patro-share-inbox";
const INBOX_URL = "/ics/shared.ics";
/** How many years "every year on this BS date" adds. */
const YEARS = 10;
const MAX_FILE = 5 * 1024 * 1024;

const configEl = document.getElementById("ics-config");
if (configEl) start(JSON.parse(configEl.textContent ?? "{}") as Config);

function start(c: Config) {
  const { lang, t } = c;
  const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
  const form = $<HTMLFormElement>("[data-add]");
  const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
  const status = $("[data-status]");
  const list = $("[data-list]");
  const addError = $("[data-add-error]");
  const one = (s: string, n: number) => {
    const [a, b] = s.split("|");
    return (n === 1 || b === undefined ? a : b).replace("{n}", numeral(n, lang));
  };
  const say = (text: string) => {
    status.textContent = text;
  };

  let range: RangeFile | null = null;
  let events: MyEvent[] = load();
  let incoming: IcsEvent[] = [];

  function load(): MyEvent[] {
    try {
      return readMyEvents(localStorage.getItem(MY_EVENTS_KEY));
    } catch {
      return [];
    }
  }
  function save(): boolean {
    try {
      if (events.length) localStorage.setItem(MY_EVENTS_KEY, serializeMyEvents(events));
      else localStorage.removeItem(MY_EVENTS_KEY);
      return true;
    } catch {
      say(t.storage);
      return false;
    }
  }
  // Another tab (or the calendar) changed them.
  addEventListener("storage", (e) => {
    if (e.key === MY_EVENTS_KEY) {
      events = load();
      render();
    }
  });

  // ─── Dates ───
  const today = () => (range ? todayBS(range) : null);
  const typed = (s: string): { bs: BSDate; ad: string } | "bad" | null => {
    if (!range || !s.trim()) return null;
    const p = parseTypedBS(s, c.months, today()?.year);
    if (!p) return "bad";
    const r = convertBSInput(range, String(p.year), p.month, String(p.day));
    return r.ok ? { bs: r.bs, ad: r.ad } : "bad";
  };
  const longDate = (bs: BSDate, ad: string) =>
    `${formatBSDate(range!, bs, lang)}, ${weekdayName(weekdayOf(ad), lang)} · ${formatADDate(ad, lang)}`;
  const bsText = (bs: BSDate) => {
    const p = (n: number) => String(n).padStart(2, "0");
    const s = `${bs.year}/${p(bs.month)}/${p(bs.day)}`;
    return lang === "ne" ? s.replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) : s;
  };
  const hint = (which: "start" | "end") => {
    const el = $(`[data-hint="${which}"]`);
    const v = typed(field(which).value);
    el.classList.toggle("ok", typeof v === "object" && v !== null);
    if (v === null) el.textContent = which === "start" ? (el.dataset.base ?? "") : "";
    else if (v === "bad") el.textContent = t.badDate;
    else el.textContent = longDate(v.bs, v.ad) + (isProvisional(range!, v.bs.year) ? ` · ${t.provisional}` : "");
  };
  const startHint = $('[data-hint="start"]');
  startHint.dataset.base = startHint.textContent ?? "";
  for (const which of ["start", "end"] as const) field(which).addEventListener("input", () => hint(which));

  // ─── Options ───
  const endField = $("[data-end-field]");
  const times = $("[data-times]");
  field("multi").addEventListener("change", () => (endField.hidden = !field("multi").checked));
  field("timed").addEventListener("change", () => (times.hidden = !field("timed").checked));

  // ─── Picker ───
  const picker = $("[data-picker]");
  const grid = $("[data-pick-grid]");
  let target: "start" | "end" = "start";
  let view = { year: 0, month: 0 };
  const drawPicker = () => {
    if (!range) return;
    const info = monthInfo(range, view.year, view.month);
    if (!info) return;
    $("[data-pick-title]").textContent = `${c.shown[view.month - 1]} ${numeral(view.year, lang)}`;
    const chosen = typed(field(target).value);
    const now = today();
    const cells: string[] = [];
    for (let w = 0; w < 7; w++) cells.push(`<span class="wd" aria-hidden="true">${weekdayName(w, lang, true)}</span>`);
    for (let i = 0; i < info.firstWeekday; i++) cells.push("<span></span>");
    for (let d = 1; d <= info.days; d++) {
      const ad = toAD(range, { year: view.year, month: view.month, day: d })!;
      const wd = weekdayOf(ad);
      const on = typeof chosen === "object" && chosen && chosen.bs.year === view.year && chosen.bs.month === view.month && chosen.bs.day === d;
      const isToday = now && now.year === view.year && now.month === view.month && now.day === d;
      const label = `${formatBSDate(range, { year: view.year, month: view.month, day: d }, lang)}, ${weekdayName(wd, lang)}`;
      cells.push(
        `<button type="button" data-day="${d}" class="${wd === 6 ? "red" : ""}" aria-pressed="${on}" aria-label="${label}"${isToday ? ' aria-current="date"' : ""}>${numeral(d, lang)}<small>${numeral(Number(ad.slice(8)), lang)}</small></button>`,
      );
    }
    grid.innerHTML = cells.join("");
  };
  const step = (n: number) => {
    let m = view.month + n;
    let y = view.year;
    if (m < 1) [m, y] = [12, y - 1];
    if (m > 12) [m, y] = [1, y + 1];
    if (range && monthInfo(range, y, m)) view = { year: y, month: m };
    drawPicker();
  };
  $("[data-pick-prev]").addEventListener("click", () => step(-1));
  $("[data-pick-next]").addEventListener("click", () => step(1));
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-pick]")) {
    b.addEventListener("click", () => {
      const which = b.dataset.pick as "start" | "end";
      const open = !picker.hidden && target === which;
      for (const o of document.querySelectorAll("[data-pick]")) o.setAttribute("aria-expanded", "false");
      if (open) {
        picker.hidden = true;
        return;
      }
      target = which;
      const v = typed(field(which).value) ?? typed(field("start").value);
      const base = typeof v === "object" && v ? v.bs : today();
      if (!base) return;
      view = { year: base.year, month: base.month };
      picker.hidden = false;
      b.setAttribute("aria-expanded", "true");
      drawPicker();
    });
  }
  grid.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-day]");
    if (!b) return;
    field(target).value = bsText({ ...view, day: Number(b.dataset.day) });
    hint(target);
    picker.hidden = true;
    document.querySelector<HTMLButtonElement>(`[data-pick="${target}"]`)?.setAttribute("aria-expanded", "false");
    field(target).focus();
  });
  picker.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      picker.hidden = true;
      document.querySelector<HTMLButtonElement>(`[data-pick="${target}"]`)?.focus();
    }
  });

  // ─── Adding ───
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`) + "@400bc.com";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!range) return;
    const fail = (msg: string, focus: string) => {
      addError.textContent = msg;
      addError.hidden = false;
      field(focus).focus();
    };
    addError.hidden = true;
    const title = field("title").value.trim();
    if (!title) return fail(t.needTitle, "title");
    const s = typed(field("start").value);
    if (s === null) return fail(t.needDate, "start");
    if (s === "bad") return fail(t.badDate, "start");
    let e2 = s;
    let days = 0;
    if (field("multi").checked && field("end").value.trim()) {
      const v = typed(field("end").value);
      if (v === null || v === "bad") return fail(t.badDate, "end");
      if (v.ad < s.ad) return fail(t.endBefore, "end");
      days = Math.round((Date.parse(v.ad) - Date.parse(s.ad)) / 86_400_000);
      if (days > 366) return fail(t.tooLong, "end");
      e2 = v;
    }
    const timed = field("timed").checked && /^\d\d:\d\d$/.test(field("time").value);
    const base: Omit<MyEvent, "uid" | "start" | "end"> = { title };
    if (timed) {
      base.time = field("time").value;
      if (/^\d\d:\d\d$/.test(field("endTime").value)) base.endTime = field("endTime").value;
    }
    const note = field("description").value.trim();
    if (note) base.description = note;
    const made: MyEvent[] = [];
    if (field("yearly").checked) {
      const series = uid();
      for (let y = s.bs.year; y < s.bs.year + YEARS && y <= range.last_year; y++) {
        // The same BS day; the month's last day where that year's month is shorter.
        const info = monthInfo(range, y, s.bs.month);
        if (!info) break;
        const startAD = toAD(range, { year: y, month: s.bs.month, day: Math.min(s.bs.day, info.days) })!;
        const endAD = new Date(Date.parse(startAD) + days * 86_400_000).toISOString().slice(0, 10);
        const ev: MyEvent = { ...base, uid: `${y}-${series}`, start: startAD, end: endAD, series };
        if (isProvisional(range, y)) ev.description = [base.description, t.provisional].filter(Boolean).join("\n");
        made.push(ev);
      }
    } else {
      const ev: MyEvent = { ...base, uid: uid(), start: s.ad, end: e2.ad };
      if (isProvisional(range, s.bs.year)) ev.description = [base.description, t.provisional].filter(Boolean).join("\n");
      made.push(ev);
    }
    events = mergeEvents(events, made).events;
    if (!save()) return;
    render();
    say(one(t.added, made.length));
    form.reset();
    endField.hidden = true;
    times.hidden = true;
    hint("start");
    hint("end");
    field("title").focus();
  });

  // ─── The list ───
  const when = (e: IcsEvent) => {
    if (!range) return e.start;
    const sb = toBS(range, e.start);
    let s = sb ? longDate(sb, e.start) : formatADDate(e.start, lang);
    if (e.end !== e.start) {
      const eb = toBS(range, e.end);
      s += ` → ${eb ? `${formatBSDate(range, eb, lang)} · ${formatADDate(e.end, lang)}` : formatADDate(e.end, lang)}`;
    }
    const dig = (x: string) => (lang === "ne" ? x.replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) : x);
    if (e.time) s += ` · ${dig(e.time)}${e.endTime ? `–${dig(e.endTime)}` : ""}`;
    return s;
  };
  const row = (e: IcsEvent, extra = "", removable = true, key = e.uid) => {
    const li = document.createElement("li");
    const what = document.createElement("span");
    what.className = "what";
    what.textContent = e.title;
    const at = document.createElement("span");
    at.className = "when";
    at.textContent = when(e) + extra;
    li.append(what, at);
    if (removable) {
      const x = document.createElement("button");
      x.type = "button";
      x.className = "remove";
      x.dataset.remove = key;
      x.textContent = "×";
      x.setAttribute("aria-label", `${t.remove}: ${e.title}`);
      li.append(x);
    }
    return li;
  };
  function render() {
    list.replaceChildren();
    const seen = new Set<string>();
    for (const e of events) {
      if (e.series) {
        if (seen.has(e.series)) continue;
        seen.add(e.series);
        const n = events.filter((x) => x.series === e.series).length;
        list.append(row(e, ` · ${t.every}${t.times.replace("{n}", numeral(n, lang))}`, true, "series:" + e.series));
      } else list.append(row(e));
    }
    $("[data-empty]").hidden = events.length > 0;
    $("[data-count]").textContent = events.length ? `(${numeral(seen.size + events.filter((e) => !e.series).length, lang)})` : "";
    $("[data-clear]").hidden = events.length === 0;
  }
  list.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-remove]");
    if (!b) return;
    const key = b.dataset.remove ?? "";
    events = key.startsWith("series:") ? events.filter((x) => x.series !== key.slice(7)) : events.filter((x) => x.uid !== key);
    save();
    render();
    say(t.removed);
  });
  const clear = $<HTMLButtonElement>("[data-clear]");
  const clearLabel = clear.textContent ?? "";
  let armed = 0;
  clear.addEventListener("click", () => {
    // Two taps, not a confirm() dialog, which some installed apps never show.
    if (Date.now() - armed > 4000) {
      armed = Date.now();
      clear.textContent = t.clearAgain;
      setTimeout(() => (clear.textContent = clearLabel), 4000);
      return;
    }
    events = [];
    save();
    render();
    clear.textContent = clearLabel;
    say(t.cleared);
  });

  // ─── The file ───
  const holidayBox = document.querySelector<HTMLInputElement>("[data-holidays]");
  const holidayYear = () => {
    const el = document.querySelector<HTMLElement>("[data-holiday-year]");
    return Number(el instanceof HTMLSelectElement ? el.value : el?.dataset.value);
  };
  async function holidays(): Promise<IcsEvent[]> {
    if (!holidayBox?.checked || !range) return [];
    const year = holidayYear();
    const data = (await (await fetch(`/calendar/data/events/${year}.json`)).json()) as EventsFile;
    if (!data.official_holidays) return [];
    const out: IcsEvent[] = [];
    for (let m = 1; m <= 12; m++) {
      const info = monthInfo(range, year, m);
      if (!info) continue;
      for (let d = 1; d <= info.days; d++) {
        const day = data.days[`${m}-${d}`];
        if (!day?.holiday) continue;
        const ad = toAD(range, { year, month: m, day: d })!;
        const p = (n: number) => String(n).padStart(2, "0");
        // The same uid as the calendar's holiday feed, so the two never show twice.
        out.push({ uid: `${year}-${p(m)}-${p(d)}-holiday@400bc.com`, title: day.festival || t.holiday, start: ad, end: ad, description: `${t.holiday} · ${formatBSDate(range, { year, month: m, day: d }, lang)}` });
      }
    }
    return out;
  }
  async function file(list: IcsEvent[]): Promise<File | null> {
    const extra = await holidays().catch(() => []);
    if (!list.length && !extra.length) {
      say(t.nothing);
      return null;
    }
    // Every event says where it was made, with a link back: the file travels to people who never saw the page.
    const text = writeIcs([...list, ...extra], { name: t.calName, credit: t.credit, url: `${location.origin}${c.page}` });
    if (extra.length) say(one(t.holidays, extra.length));
    if (new Blob([text]).size > 1_000_000) say(t.overGoogle);
    return new File([text], "400bc-events.ics", { type: "text/calendar" });
  }
  function download(f: File) {
    const url = URL.createObjectURL(f);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  $("[data-download]").addEventListener("click", async () => {
    const f = await file(events);
    if (f) download(f);
  });
  // The share sheet takes an .ics only where the browser allows that type:
  // Safari does; Chrome's list has no calendar files, so it gets no button.
  const shareBtn = $<HTMLButtonElement>("[data-share]");
  const probe = new File(["BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n"], "x.ics", { type: "text/calendar" });
  if (navigator.canShare?.({ files: [probe] })) shareBtn.hidden = false;
  shareBtn.addEventListener("click", async () => {
    const f = await file(events);
    if (!f) return;
    try {
      await navigator.share({ files: [f], title: t.calName });
    } catch (err) {
      if ((err as DOMException).name === "AbortError") return;
      download(f);
      say(t.shareFailed);
    }
  });

  // ─── A link for colleagues ───
  const linkFor = () => `${location.origin}${c.page}#${packEvents(events)}`;
  $("[data-link]").addEventListener("click", async () => {
    if (!events.length) return say(t.nothing);
    const url = linkFor();
    const note = events.length > LINK_MAX ? " " + t.linkTooMany.replace(/\{n\}/g, numeral(LINK_MAX, lang)) : "";
    // On a phone the share sheet (any chat app); elsewhere the clipboard.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: t.calName, text: t.shareText, url });
        if (note) say(note.trim());
        return;
      } catch (err) {
        if ((err as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      say(t.linkCopied + note);
    } catch {
      history.replaceState(null, "", url);
      say(t.linkFailed);
    }
  });

  // A plain HTML link for an office's own site: a public link to 400bc.com, carrying the events.
  $("[data-site]").addEventListener("click", async () => {
    if (!events.length) return say(t.nothing);
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    const code = `<a href="${esc(linkFor())}">${esc(t.siteLink)}</a>`;
    try {
      await navigator.clipboard.writeText(code);
      say(t.siteCopied);
    } catch {
      say(t.linkFailed);
    }
  });

  // ─── Incoming: a file, a link, or a file shared to the installed app ───
  const panel = $("[data-incoming]");
  const showIncoming = (list: IcsEvent[], title: string) => {
    incoming = list;
    $("[data-incoming-title]").textContent = title;
    const ul = $("[data-incoming-list]");
    ul.replaceChildren(...list.slice(0, 50).map((e) => row(e, "", false)));
    if (list.length > 50) {
      const li = document.createElement("li");
      li.textContent = `+ ${numeral(list.length - 50, lang)}`;
      ul.append(li);
    }
    panel.hidden = false;
    panel.scrollIntoView({ block: "start" });
  };
  const closeIncoming = () => {
    panel.hidden = true;
    incoming = [];
    if (location.hash || location.search) history.replaceState(null, "", location.pathname);
  };
  $("[data-incoming-close]").addEventListener("click", closeIncoming);
  $("[data-incoming-add]").addEventListener("click", () => {
    const r = mergeEvents(events, incoming.map((e) => ({ ...e, imported: true })));
    events = r.events;
    if (!save()) return;
    render();
    const [a, b, c2] = t.imported.split("|");
    say(a.replace("{n}", numeral(r.added, lang)) + (r.updated ? b.replace("{u}", numeral(r.updated, lang)) : c2) + (r.dropped ? " " + t.importTruncated : ""));
    closeIncoming();
  });
  $("[data-incoming-file]").addEventListener("click", async () => {
    const f = await file(incoming);
    if (f) download(f);
  });
  const readFile = (text: string) => {
    if (!/BEGIN:VCALENDAR|BEGIN:VEVENT/i.test(text)) return say(t.notIcs);
    const first = range!.years[String(range!.first_year)][0].start_ad;
    const lastMonth = range!.years[String(range!.last_year)].at(-1)!;
    const last = new Date(Date.parse(lastMonth.start_ad) + (lastMonth.days - 1) * 86_400_000).toISOString().slice(0, 10);
    const all = parseIcs(text);
    const r = parseIcs(text, { from: first, to: last, max: 3000 });
    const notes = [r.repeatsCut ? t.importCut.replace("{n}", numeral(r.repeatsCut, lang)) : "", r.truncated ? t.importTruncated : "", all.events.length > r.events.length && !r.truncated ? t.importOutside : ""].filter(Boolean);
    if (!r.events.length) return say([t.importNone, ...notes].join(" "));
    showIncoming(r.events, one(t.sharedFile, r.events.length));
    say(notes.join(" "));
  };
  const input = $<HTMLInputElement>("[data-import]");
  input.addEventListener("change", async () => {
    const f = input.files?.[0];
    input.value = "";
    if (!f || !range) return;
    if (f.size > MAX_FILE) return say(t.tooBig);
    readFile(await f.text());
  });
  async function arrived() {
    const fromLink = location.hash.includes("e=") ? unpackEvents(location.hash) : null;
    if (fromLink) {
      if (fromLink.length) showIncoming(fromLink, one(t.shared, fromLink.length));
      else say(t.linkBroken);
      return;
    }
    if (new URLSearchParams(location.search).has("shared") && "caches" in window) {
      const cache = await caches.open(INBOX);
      const res = await cache.match(INBOX_URL);
      await cache.delete(INBOX_URL);
      if (!res) return;
      const text = await res.text();
      if (text.length > MAX_FILE) return say(t.tooBig);
      readFile(text);
    }
  }
  addEventListener("hashchange", () => void arrived());
  // An .ics opened with the installed app (the manifests' file_handlers, on computers).
  const queue = (window as unknown as { launchQueue?: { setConsumer(f: (p: { files: { getFile(): Promise<File> }[] }) => void): void } }).launchQueue;
  queue?.setConsumer(async (params) => {
    const f = await params.files[0]?.getFile();
    if (!f) return;
    if (f.size > MAX_FILE) return say(t.tooBig);
    const text = await f.text();
    const wait = () => (range ? readFile(text) : setTimeout(wait, 100));
    wait();
  });

  render();
  fetch("/calendar/data/range.json")
    .then((r) => r.json())
    .then((data: RangeFile) => {
      range = data;
      render();
      hint("start");
      void arrived();
    })
    .catch(() => {});
}
