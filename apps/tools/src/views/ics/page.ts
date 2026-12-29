/**
 * /ics in the browser (.arch/0024): the reader's events, typed or picked in
 * BS, kept in localStorage, written out as one .ics file or a link.
 * Nothing here talks to a server but for the calendar's own data files.
 */
import {
  convertBSInput,
  CSV_MAX_ROWS,
  csvEvents,
  eventFor,
  findTypedBS,
  parseTypedBS,
  isRedDay,
  LEAVE_KEY,
  leaveDaysUsed,
  readLeave,
  formatADDate,
  formatBSDate,
  isProvisional,
  mergeEvents,
  monthInfo,
  MY_EVENTS_KEY,
  numeral,
  packEvents,
  LINK_MAX,
  parseEventsCsv,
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
  /** The event (or "every year" series) the form is changing, if any. */
  let editing: { uid: string; series?: string } | null = null;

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
  const ascii = (x: string) => x.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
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
  // The shown year's holidays, for the red days; until it loads, Saturdays alone are red.
  let pickerEvents: EventsFile | undefined;
  let pickerYear = 0;
  const drawPicker = () => {
    if (!range) return;
    if (pickerYear !== view.year) {
      pickerYear = view.year;
      pickerEvents = undefined;
      const year = view.year;
      void eventsOf(year).then((f) => {
        if (year === view.year && f) {
          pickerEvents = f;
          if (!picker.hidden) drawPicker();
        }
      });
    }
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
      const red = isRedDay(eventFor(pickerEvents, { year: view.year, month: view.month, day: d }), wd);
      const on = typeof chosen === "object" && chosen && chosen.bs.year === view.year && chosen.bs.month === view.month && chosen.bs.day === d;
      const isToday = now && now.year === view.year && now.month === view.month && now.day === d;
      const label = `${formatBSDate(range, { year: view.year, month: view.month, day: d }, lang)}, ${weekdayName(wd, lang)}`;
      cells.push(
        `<button type="button" data-day="${d}" class="${red ? "red" : ""}" aria-pressed="${on}" aria-label="${label}"${isToday ? ' aria-current="date"' : ""}>${numeral(d, lang)}<small>${numeral(Number(ad.slice(8)), lang)}</small></button>`,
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

  // ─── Speaking an event ───
  // The browser's speech recognition where it works. An installed app on an
  // iPhone has the API but it never listens there, so it gets no button at
  // all. Where it fails otherwise (Safari has no Nepali), the keyboard's own
  // microphone (dictation) is the way, and the date is taken out of what it
  // typed into the title.
  type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onerror: ((e: { error?: string }) => void) | null; onend: (() => void) | null };
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  const voice = $<HTMLButtonElement>("[data-voice]");
  const voiceHint = $("[data-voice-hint]");
  const iosApp = (navigator as { standalone?: boolean }).standalone === true;
  let keyboard = !Speech;
  /** Whether the title may hold a dictated date, still to be taken out. */
  let dictated = false;
  const takeDate = (text: string) => {
    const found = range ? findTypedBS(text, c.months, today()?.year) : null;
    field("title").value = (found?.rest || text).slice(0, 200);
    if (found) {
      field("start").value = bsText(found.date);
      hint("start");
    }
    return !!found;
  };
  const useKeyboard = (focus: boolean) => {
    keyboard = true;
    dictated = true;
    voiceHint.textContent = t.dictate;
    if (focus) field("title").focus();
  };
  field("title").addEventListener("change", () => {
    if (!dictated || field("start").value.trim()) return;
    if (takeDate(field("title").value.trim())) {
      dictated = false;
      voiceHint.textContent = `${t.heard} ${t.voiceNote}`;
    }
  });
  if (!iosApp && (Speech || matchMedia("(pointer: coarse)").matches)) {
    $("[data-voice-box]").hidden = false;
    let rec: Recognition | null = null;
    let heard = false;
    voice.addEventListener("click", () => {
      if (keyboard || !Speech) return useKeyboard(true);
      if (rec) return rec.stop();
      rec = new Speech();
      rec.lang = lang === "ne" ? "ne-NP" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      heard = false;
      rec.onresult = (e) => {
        heard = true;
        takeDate((e.results[0]?.[0]?.transcript ?? "").trim());
        voiceHint.textContent = `${t.heard} ${t.voiceNote}`;
      };
      rec.onerror = (e) => {
        // Blocked, or no speech service for this language: the keyboard from now on.
        if (e.error && e.error !== "no-speech" && e.error !== "aborted") useKeyboard(false);
        else voiceHint.textContent = t.voiceFailed;
      };
      rec.onend = () => {
        if (!heard && voiceHint.textContent === t.listening) voiceHint.textContent = t.voiceFailed;
        voice.setAttribute("aria-pressed", "false");
        rec = null;
      };
      voiceHint.textContent = t.listening;
      voice.setAttribute("aria-pressed", "true");
      try {
        rec.start();
      } catch {
        rec = null;
        voice.setAttribute("aria-pressed", "false");
        useKeyboard(true);
      }
    });
  }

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
    if (field("multi").checked && field("end").value.trim()) {
      const v = typed(field("end").value);
      if (v === null || v === "bad") return fail(t.badDate, "end");
      if (v.ad < s.ad) return fail(t.endBefore, "end");
      if (Date.parse(v.ad) - Date.parse(s.ad) > 366 * 86_400_000) return fail(t.tooLong, "end");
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
    if (field("leave").checked) base.leave = true;
    // A changed event keeps its uid, so a calendar that imports the file again updates it.
    const old = editing && !editing.series ? events.find((x) => x.uid === editing!.uid) : undefined;
    const made = build(base, s, e2.ad, field("yearly").checked ? (editing?.series ?? uid()) : undefined, old);
    const was = editing;
    if (was) events = events.filter((x) => (was.series ? x.series !== was.series : x.uid !== was.uid));
    const merged = mergeEvents(events, made);
    events = merged.events;
    if (!save()) return;
    render();
    say((was ? t.saved : one(t.added, made.length)) + (merged.dropped ? " " + t.importTruncated : ""));
    dictated = false;
    stopEditing();
    form.reset();
    endField.hidden = true;
    times.hidden = true;
    hint("start");
    hint("end");
    field("title").focus();
  });

  /**
   * The events one entry makes: one, or a series of YEARS on the same BS day
   * when `series` is given. `s` is its first day, `endAD` its last.
   */
  function build(base: Omit<MyEvent, "uid" | "start" | "end">, s: { bs: BSDate; ad: string }, endAD: string, series?: string, old?: MyEvent): MyEvent[] {
    const r = range!;
    const days = Math.round((Date.parse(endAD) - Date.parse(s.ad)) / 86_400_000);
    const made: MyEvent[] = [];
    if (series) {
      for (let y = s.bs.year; y < s.bs.year + YEARS && y <= r.last_year; y++) {
        // The same BS day; the month's last day where that year's month is shorter.
        const info = monthInfo(r, y, s.bs.month);
        if (!info) break;
        const startAD = toAD(r, { year: y, month: s.bs.month, day: Math.min(s.bs.day, info.days) })!;
        const end = new Date(Date.parse(startAD) + days * 86_400_000).toISOString().slice(0, 10);
        const ev: MyEvent = { ...base, uid: `${y}-${series}`, start: startAD, end, series };
        if (isProvisional(r, y)) ev.description = [base.description, t.provisional].filter(Boolean).join("\n");
        made.push(ev);
      }
    } else {
      const ev: MyEvent = { ...base, uid: old?.uid ?? uid(), start: s.ad, end: endAD };
      if (old?.imported) ev.imported = true;
      if (isProvisional(r, s.bs.year)) ev.description = [base.description, t.provisional].filter(Boolean).join("\n");
      made.push(ev);
    }
    return made;
  }

  const submitBtn = $<HTMLButtonElement>("[data-submit]");
  const addLabel = submitBtn.textContent ?? "";
  const cancelBtn = $<HTMLButtonElement>("[data-cancel]");
  function stopEditing() {
    editing = null;
    submitBtn.textContent = addLabel;
    cancelBtn.hidden = true;
  }
  cancelBtn.addEventListener("click", () => {
    stopEditing();
    form.reset();
    endField.hidden = true;
    times.hidden = true;
    hint("start");
    hint("end");
  });
  function edit(key: string) {
    if (!range) return;
    const series = key.startsWith("series:") ? key.slice(7) : undefined;
    // A series is changed from its first year, so no earlier year is lost.
    const e = series ? events.filter((x) => x.series === series).sort((a, b) => a.start.localeCompare(b.start))[0] : events.find((x) => x.uid === key);
    if (!e) return;
    form.reset();
    editing = { uid: e.uid, series };
    const sb = toBS(range, e.start);
    const eb = toBS(range, e.end);
    field("title").value = e.title;
    field("start").value = sb ? bsText(sb) : "";
    const multi = e.end !== e.start;
    field("multi").checked = multi;
    endField.hidden = !multi;
    field("end").value = multi && eb ? bsText(eb) : "";
    field("timed").checked = !!e.time;
    times.hidden = !e.time;
    field("time").value = e.time ?? "10:00";
    field("endTime").value = e.endTime ?? "11:00";
    field("yearly").checked = !!series;
    field("leave").checked = !!e.leave;
    field("description").value = (e.description ?? "").replace("\n" + t.provisional, "").replace(t.provisional, "");
    hint("start");
    hint("end");
    submitBtn.textContent = t.save;
    cancelBtn.hidden = false;
    form.scrollIntoView({ block: "start" });
    field("title").focus();
  }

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
    if ((e as MyEvent).leave) {
      const tag = document.createElement("span");
      tag.className = "leave-tag";
      tag.textContent = ` · ${t.leaveTag}`;
      what.append(tag);
    }
    const at = document.createElement("span");
    at.className = "when";
    at.textContent = when(e) + extra;
    li.append(what, at);
    if (removable) {
      const ed = document.createElement("button");
      ed.type = "button";
      ed.className = "remove edit";
      ed.dataset.edit = key;
      ed.textContent = t.edit;
      ed.setAttribute("aria-label", `${t.edit}: ${e.title}`);
      li.append(ed);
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
    void showLeave();
  }

  // ─── Leave counter ───
  const leaveDaysEl = $<HTMLInputElement>("[data-leave-days]");
  const leaveStartEl = $<HTMLSelectElement>("[data-leave-start]");
  const loadLeave = () => {
    try {
      return readLeave(localStorage.getItem(LEAVE_KEY));
    } catch {
      return null;
    }
  };
  const settings = loadLeave();
  if (settings) {
    leaveDaysEl.value = String(settings.days);
    leaveStartEl.value = String(settings.startMonth);
  }
  const saveLeave = () => {
    const days = Number(ascii(leaveDaysEl.value));
    try {
      if (days > 0) localStorage.setItem(LEAVE_KEY, JSON.stringify({ days, startMonth: Number(leaveStartEl.value) }));
      else localStorage.removeItem(LEAVE_KEY);
    } catch {
      say(t.storage);
    }
    void showLeave();
  };
  leaveDaysEl.addEventListener("change", saveLeave);
  leaveStartEl.addEventListener("change", saveLeave);
  const eventsFiles = new Map<number, Promise<EventsFile | undefined>>();
  const eventsOf = (year: number) => {
    if (!eventsFiles.has(year)) eventsFiles.set(year, fetch(`/calendar/data/events/${year}.json`).then((r) => (r.ok ? (r.json() as Promise<EventsFile>) : undefined)).catch(() => undefined));
    return eventsFiles.get(year)!;
  };
  async function showLeave() {
    const line = $("[data-leave-line]");
    const now = today();
    if (!range || !now) return;
    const s = loadLeave();
    const startMonth = s?.startMonth ?? 1;
    const y0 = now.month >= startMonth ? now.year : now.year - 1;
    const from = toAD(range, { year: y0, month: startMonth, day: 1 });
    const nextStart = toAD(range, { year: y0 + 1, month: startMonth, day: 1 });
    if (!from || !nextStart) return;
    const to = new Date(Date.parse(nextStart) - 86_400_000).toISOString().slice(0, 10);
    const hasLeave = events.some((e) => e.leave);
    if (!hasLeave && !s) {
      line.textContent = "";
      return;
    }
    // Saturdays always; public holidays and days off from the calendar's data.
    const files = new Map<number, EventsFile | undefined>();
    for (const y of [y0, y0 + 1]) files.set(y, await eventsOf(y));
    const off = (ad: string) => {
      const bs = toBS(range!, ad);
      return !!bs && isRedDay(eventFor(files.get(bs.year), bs), weekdayOf(ad));
    };
    const used = leaveDaysUsed(events, from, to, off);
    const f = formatBSDate(range, toBS(range, from)!, lang);
    const tEnd = formatBSDate(range, toBS(range, to)!, lang);
    const fill = (x: string) => x.replace("{u}", numeral(used, lang)).replace("{n}", s ? (lang === "ne" ? String(s.days).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) : String(s.days)) : "").replace("{f}", f).replace("{t}", tEnd);
    line.textContent = (s ? fill(t.leaveUsed) : fill(t.leaveTaken)) + " " + t.leaveNote;
  }
  list.addEventListener("click", (e) => {
    const ed = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-edit]");
    if (ed) return edit(ed.dataset.edit ?? "");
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
    const r = parseIcs(text, { from: first, to: last, max: 3000 });
    const notes = [r.repeatsCut ? t.importCut.replace("{n}", numeral(r.repeatsCut, lang)) : "", r.truncated ? t.importTruncated : "", r.outside ? t.importOutside : ""].filter(Boolean);
    if (!r.events.length) return say([t.importNone, ...notes].join(" "));
    showIncoming(r.events, one(t.sharedFile, r.events.length));
    say(notes.join(" "));
  };
  /** A spreadsheet's rows (@patro/core's csv.ts), made into events as the form makes them. */
  const readCsv = (text: string) => {
    const r = parseEventsCsv(text, c.months, today()?.year);
    const { events: made, bad } = csvEvents(range!, r.events, t.provisional);
    bad.push(...r.problems.map((p) => p.line));
    bad.sort((a, b) => a - b);
    const lines = bad.slice(0, 10).map((n) => numeral(n, lang)).join(", ") + (bad.length > 10 ? "…" : "");
    const notes = [bad.length ? one(t.csvBad, bad.length).replace("{l}", lines) : "", r.truncated ? t.csvMany.replace("{n}", numeral(CSV_MAX_ROWS, lang)) : ""].filter(Boolean).join(" ");
    if (!made.length) return say([t.csvNone, notes].filter(Boolean).join(" "));
    showIncoming(made, one(t.sharedFile, made.length));
    say(notes);
  };
  const input = $<HTMLInputElement>("[data-import]");
  input.addEventListener("change", async () => {
    const f = input.files?.[0];
    input.value = "";
    if (!f || !range) return;
    if (f.size > MAX_FILE) return say(t.tooBig);
    const text = await f.text();
    if (/\.(csv|tsv|txt)$/i.test(f.name) || /csv|tab-separated/i.test(f.type) || !/BEGIN:VCALENDAR|BEGIN:VEVENT/i.test(text)) readCsv(text);
    else readFile(text);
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
      // From the calendar's "Add your own event": ?date=2083-09-15 or ?month=2083-09.
      const q = new URLSearchParams(location.search);
      const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(q.get("date") ?? "");
      const m = /^(\d{4})-(\d{2})$/.exec(q.get("month") ?? "");
      if (d && monthInfo(data, Number(d[1]), Number(d[2]))) {
        field("start").value = bsText({ year: Number(d[1]), month: Number(d[2]), day: Number(d[3]) });
        field("title").focus();
      } else if (m && monthInfo(data, Number(m[1]), Number(m[2]))) {
        view = { year: Number(m[1]), month: Number(m[2]) };
        target = "start";
        picker.hidden = false;
        drawPicker();
        field("title").focus();
      }
      render();
      hint("start");
      void arrived();
    })
    .catch(() => {});
}
