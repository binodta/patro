/**
 * iCalendar (RFC 5545) files for a reader's own events (.arch/0024): written
 * for Google Calendar, Outlook and phone calendars, and read back from what
 * those calendars export. Pure, so every rule is tested here.
 *
 * Events are held in Nepal's wall time, the way the rest of patro holds days:
 * `start` and `end` are Nepal days (`YYYY-MM-DD`, `end` inclusive), and a
 * timed event's `time`/`endTime` are Nepal clock times (`HH:MM`). Written out,
 * an all-day event is a DATE (end exclusive, as the RFC has it) and a timed
 * one is UTC, so no calendar needs a time-zone definition to place it.
 */

/** Nepal's offset from UTC, in minutes: +05:45 all year since 1986. */
const NEPAL_OFFSET = 345;

export interface IcsEvent {
  /** Unique and stable: an import of the same file twice updates, not doubles. */
  uid: string;
  title: string;
  /** The first Nepal day, `YYYY-MM-DD`. */
  start: string;
  /** The last Nepal day, inclusive. Equal to `start` for a one-day event. */
  end: string;
  /** Start time in Nepal, `HH:MM`; absent for an all-day event. */
  time?: string;
  /** End time in Nepal, `HH:MM`, on `end`. */
  endTime?: string;
  description?: string;
  location?: string;
}

export interface WriteOptions {
  /** The calendar's name, shown by some apps when the file is imported. */
  name?: string;
  /** DTSTAMP; the moment the file is written. */
  now?: Date;
  /** A line added at the end of every event's description, like "Made with 400bc.com/ics". */
  credit?: string;
  /** A URL property on every event: the page the file came from. */
  url?: string;
}

const DAY = 86_400_000;
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** `YYYY-MM-DD` plus whole days. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
}

const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().startsWith(s);
const isTime = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** A UTC stamp, `YYYYMMDDTHHMMSSZ`. */
function utcStamp(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** A Nepal wall time as a UTC instant, in ms. */
function nepalToUTC(day: string, time: string): number {
  const [h, m] = time.split(":").map(Number);
  return Date.parse(day + "T00:00:00Z") + (h * 60 + m - NEPAL_OFFSET) * 60_000;
}

/** TEXT escaping (RFC 5545 §3.3.11): backslash, semicolon, comma, newline. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * Folds a content line at 75 octets (RFC 5545 §3.1), never inside a UTF-8
 * sequence: every Devanagari letter is three octets, and a split one shows as
 * "?" in some importers. Lines end in CRLF.
 */
export function foldLine(line: string): string {
  const out: string[] = [];
  let current = "";
  let octets = 0;
  let limit = 75;
  for (const ch of line) {
    const size = utf8Length(ch);
    if (octets + size > limit) {
      out.push(current);
      current = "";
      octets = 0;
      limit = 74; // a continuation line starts with one space
    }
    current += ch;
    octets += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

function utf8Length(ch: string): number {
  const c = ch.codePointAt(0) as number;
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
}

/** Removes characters no calendar shows and that break a content line. */
function clean(value: string): string {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
}

/** Writes a whole calendar file. Events that are not valid are left out. */
export function writeIcs(events: IcsEvent[], options: WriteOptions = {}): string {
  const stamp = utcStamp((options.now ?? new Date()).getTime());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//400bc.com//patro events//NE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  if (options.name) lines.push(`X-WR-CALNAME:${escapeText(clean(options.name))}`);
  for (const e of events) {
    if (!isDay(e.start) || !isDay(e.end) || e.end < e.start || !clean(e.title)) continue;
    lines.push("BEGIN:VEVENT", `UID:${clean(e.uid).replace(/[\r\n]/g, "") || "event@400bc.com"}`, `DTSTAMP:${stamp}`);
    if (isTime(e.time)) {
      const from = nepalToUTC(e.start, e.time);
      let to = isTime(e.endTime) ? nepalToUTC(e.end, e.endTime) : e.end === e.start ? from + 3_600_000 : nepalToUTC(e.end, e.time) + 3_600_000;
      if (to <= from) to = from + 3_600_000;
      lines.push(`DTSTART:${utcStamp(from)}`, `DTEND:${utcStamp(to)}`);
    } else {
      // An all-day event ends the day after its last day (exclusive).
      lines.push(`DTSTART;VALUE=DATE:${e.start.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(e.end, 1).replace(/-/g, "")}`);
    }
    lines.push(`SUMMARY:${escapeText(clean(e.title))}`);
    const description = [e.description && clean(e.description), options.credit && clean(options.credit)].filter(Boolean).join("\n\n");
    if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
    if (e.location && clean(e.location)) lines.push(`LOCATION:${escapeText(clean(e.location))}`);
    if (options.url && /^https:\/\/[^\s]+$/.test(options.url)) lines.push(`URL:${options.url}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

// ─── Reading ─────────────────────────────────────────────────────────────

export interface ReadOptions {
  /** The first Nepal day to keep occurrences from (inclusive). */
  from?: string;
  /** The last Nepal day to keep occurrences to (inclusive). */
  to?: string;
  /** The most events to return, repeats counted one by one. */
  max?: number;
  /** The day a long repeat's kept dates centre on (default today): a daily
   * meeting since 2023 keeps this year's dates, not its first thousand. */
  focus?: string;
}

export interface ReadResult {
  events: IcsEvent[];
  /** VEVENTs left out: no date, cancelled, or not understood. */
  skipped: number;
  /** Repeating events whose rule was not understood: only their first date was kept. */
  repeatsCut: number;
  /** True when `max` cut the list short. */
  truncated: boolean;
  /** Events, or dates of a repeat, that fall outside the window and were left out. */
  outside: number;
}

interface Prop {
  name: string;
  params: Record<string, string>;
  value: string;
}

/** Unfolds and splits the content lines (CRLF, LF or CR; folded with a space or tab). */
function contentLines(text: string): Prop[] {
  const raw = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const out: Prop[] = [];
  for (const line of raw) {
    if (!line.trim()) continue;
    const prop = parseLine(line);
    if (prop) out.push(prop);
  }
  return out;
}

/** NAME;PARAM=a;PARAM="b:c":value, with quoted parameter values. */
function parseLine(line: string): Prop | null {
  let i = 0;
  let quoted = false;
  let colon = -1;
  for (; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') quoted = !quoted;
    else if (ch === ":" && !quoted) {
      colon = i;
      break;
    }
  }
  if (colon < 0) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts: string[] = [];
  let cur = "";
  quoted = false;
  for (const ch of head) {
    if (ch === '"') quoted = !quoted;
    if (ch === ";" && !quoted) {
      parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  parts.push(cur);
  const name = parts[0].trim().toUpperCase();
  if (!name) return null;
  const params: Record<string, string> = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).trim().toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name, params, value };
}

/** Our own credit line ("… 400bc.com/ics"), dropped on import so a file passed around does not gather copies. */
function stripCredit(text: string): string {
  return text.replace(/(\n\n)?[^\n]*400bc\.com\/ics[^\n]*$/, "");
}

/** TEXT unescaping. */
export function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, c: string) => (c === "n" || c === "N" ? "\n" : c));
}

/** A wall time: date and minutes past midnight, in some zone. */
interface Wall {
  day: string;
  /** Minutes past midnight; null for a DATE value. */
  minutes: number | null;
}

/** How to turn a wall time in the event's zone into a UTC instant. */
type Zone = (wall: Wall) => number;

/** Reads a DATE or DATE-TIME value into a wall time and its zone. */
function readDateValue(prop: Prop, zones: Map<string, Zone>): { wall: Wall; zone: Zone } | null {
  const v = prop.value.trim();
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v);
  if (!m) return null;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  if (!isDay(day)) return null;
  if (m[4] === undefined) return { wall: { day, minutes: null }, zone: nepalZone };
  const minutes = Number(m[4]) * 60 + Number(m[5]);
  if (minutes >= 24 * 60) return null;
  if (m[7]) return { wall: { day, minutes }, zone: utcZone };
  const tzid = prop.params.TZID;
  return { wall: { day, minutes }, zone: (tzid && zoneFor(tzid, zones)) || nepalZone };
}

const utcZone: Zone = (w) => Date.parse(w.day + "T00:00:00Z") + (w.minutes ?? 0) * 60_000;
/** A floating time, or one with no zone this file can explain, is read as Nepal time. */
const nepalZone: Zone = (w) => utcZone(w) - NEPAL_OFFSET * 60_000;

/** Windows zone names Outlook writes, for the zones readers here meet most. */
const WINDOWS: Record<string, string> = {
  "nepal standard time": "Asia/Kathmandu",
  "india standard time": "Asia/Kolkata",
  "utc": "UTC",
  "gmt standard time": "Europe/London",
  "greenwich standard time": "UTC",
  "arabian standard time": "Asia/Dubai",
  "arab standard time": "Asia/Riyadh",
  "singapore standard time": "Asia/Singapore",
  "korea standard time": "Asia/Seoul",
  "tokyo standard time": "Asia/Tokyo",
  "china standard time": "Asia/Shanghai",
  "aus eastern standard time": "Australia/Sydney",
  "eastern standard time": "America/New_York",
  "central standard time": "America/Chicago",
  "mountain standard time": "America/Denver",
  "pacific standard time": "America/Los_Angeles",
  "w. europe standard time": "Europe/Berlin",
  "romance standard time": "Europe/Paris",
  "bangladesh standard time": "Asia/Dhaka",
};

function zoneFor(tzid: string, zones: Map<string, Zone>): Zone | null {
  const own = zones.get(tzid);
  const name = tzid.replace(/^\/+/, "").trim();
  const iana = WINDOWS[name.toLowerCase()] ?? name;
  if (/^asia\/kat(h)?mandu$/i.test(iana)) return nepalZone;
  const viaIntl = intlZone(iana);
  return viaIntl ?? own ?? null;
}

/**
 * A zone from the browser's own time-zone data, used only to find an
 * offset, never to format a date for display (CLAUDE.md: never `Intl` for that).
 */
function intlZone(name: string): Zone | null {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-US", { timeZone: name, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  } catch {
    return null;
  }
  const offsetAt = (ms: number) => {
    const parts: Record<string, number> = {};
    for (const p of format.formatToParts(new Date(ms))) if (p.type !== "literal") parts[p.type] = Number(p.value);
    const asUTC = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute);
    return Math.round((asUTC - ms) / 60_000);
  };
  return (w) => {
    const guess = utcZone(w);
    // Two passes find the offset in force at that wall time, across a DST change.
    let ms = guess - offsetAt(guess) * 60_000;
    ms = guess - offsetAt(ms) * 60_000;
    return ms;
  };
}

/**
 * A VTIMEZONE's offsets, for a TZID the browser does not know (a custom name).
 * Daylight time is applied by month, from its BYMONTH rules: close enough for a
 * meeting's day, which is what the grid shows.
 */
function readTimezone(props: Prop[]): [string, Zone] | null {
  let tzid = "";
  let section: "STANDARD" | "DAYLIGHT" | null = null;
  const offsets: Record<string, { to: number; month?: number }> = {};
  for (const p of props) {
    if (p.name === "TZID" && !section) tzid = p.value.trim();
    else if (p.name === "BEGIN" && (p.value === "STANDARD" || p.value === "DAYLIGHT")) section = p.value;
    else if (p.name === "END" && (p.value === "STANDARD" || p.value === "DAYLIGHT")) section = null;
    else if (section && p.name === "TZOFFSETTO") {
      const m = /^([+-])(\d{2})(\d{2})/.exec(p.value.trim());
      if (m) offsets[section] = { ...offsets[section], to: (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) };
    } else if (section && p.name === "RRULE") {
      const month = /BYMONTH=(\d+)/.exec(p.value)?.[1];
      if (month) offsets[section] = { ...offsets[section], month: Number(month), to: offsets[section]?.to ?? 0 };
    }
  }
  const std = offsets.STANDARD ?? offsets.DAYLIGHT;
  if (!tzid || !std) return null;
  const dst = offsets.DAYLIGHT;
  return [
    tzid,
    (w) => {
      let off = std.to;
      if (dst && dst.month && std.month) {
        const mon = Number(w.day.slice(5, 7));
        const inDst = dst.month < std.month ? mon >= dst.month && mon < std.month : mon >= dst.month || mon < std.month;
        if (inDst) off = dst.to;
      }
      return utcZone(w) - off * 60_000;
    },
  ];
}

/** A UTC instant as a Nepal day and clock time. */
function toNepal(ms: number): { day: string; time: string } {
  const d = new Date(ms + NEPAL_OFFSET * 60_000).toISOString();
  return { day: d.slice(0, 10), time: d.slice(11, 16) };
}

/** ISO 8601 durations as DURATION uses them: P1D, PT1H30M, P1W. */
function durationMs(value: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value.trim());
  if (!m || value.trim() === "P" || value.trim().endsWith("T")) return null;
  const [, sign, w, d, h, min, s] = m;
  const ms = ((Number(w ?? 0) * 7 + Number(d ?? 0)) * 24 * 3600 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(s ?? 0)) * 1000;
  return sign === "-" ? -ms : ms;
}

interface RawEvent {
  props: Prop[];
}

/** Reads a calendar file: its events in Nepal time, repeats spread out within the window. */
export function parseIcs(text: string, options: ReadOptions = {}): ReadResult {
  const max = options.max ?? 5000;
  const from = options.from ?? "1900-01-01";
  const to = options.to ?? "2100-12-31";
  const focus = options.focus ?? new Date().toISOString().slice(0, 10);
  let outside = 0;
  const lines = contentLines(text);

  // Split into components; only VEVENT and VTIMEZONE matter here.
  const events: RawEvent[] = [];
  const zones = new Map<string, Zone>();
  const stack: string[] = [];
  let current: Prop[] | null = null;
  let tz: Prop[] | null = null;
  for (const p of lines) {
    if (p.name === "BEGIN") {
      const what = p.value.trim().toUpperCase();
      stack.push(what);
      if (what === "VEVENT" && stack.length <= 3) current = [];
      else if (what === "VTIMEZONE") tz = [];
      else if (tz) tz.push({ ...p, value: what });
      continue;
    }
    if (p.name === "END") {
      const what = p.value.trim().toUpperCase();
      // Pop up to and including the matching BEGIN, so a stray END does not unbalance the rest.
      const at = stack.lastIndexOf(what);
      if (at >= 0) stack.length = at;
      if (what === "VEVENT" && current) {
        events.push({ props: current });
        current = null;
      } else if (what === "VTIMEZONE" && tz) {
        const read = readTimezone(tz);
        if (read) zones.set(read[0], read[1]);
        tz = null;
      } else if (tz) tz.push({ ...p, value: what });
      continue;
    }
    // Properties of a VALARM inside an event are not the event's.
    if (current && stack[stack.length - 1] === "VEVENT") current.push(p);
    else if (tz) tz.push(p);
  }

  const out: IcsEvent[] = [];
  let skipped = 0;
  let repeatsCut = 0;
  let truncated = false;
  const overrides = new Map<string, RawEvent[]>();
  const masters: RawEvent[] = [];
  for (const e of events) {
    if (first(e, "RECURRENCE-ID")) {
      const uid = first(e, "UID")?.value.trim() ?? "";
      overrides.set(uid, [...(overrides.get(uid) ?? []), e]);
    } else masters.push(e);
  }

  const push = (e: IcsEvent) => {
    if (e.end < from || e.start > to) {
      outside++;
      return true;
    }
    if (out.length >= max) {
      truncated = true;
      return false;
    }
    out.push(e);
    return true;
  };

  let anon = 0;
  for (const raw of masters) {
    const read = readEvent(raw, zones);
    if (!read) {
      skipped++;
      continue;
    }
    const uid = read.uid || `imported-${++anon}@400bc.com`;
    const rrule = first(raw, "RRULE");
    const own = overrides.get(read.uid) ?? [];
    if (!rrule) {
      if (!push({ ...read.event, uid })) break;
      continue;
    }
    const exdates = new Set<string>();
    for (const p of raw.props.filter((p) => p.name === "EXDATE")) {
      for (const v of p.value.split(",")) {
        const d = readDateValue({ ...p, value: v }, zones);
        if (d) exdates.add(occKey(d.wall, d.zone));
      }
    }
    const replaced = new Map<string, RawEvent>();
    for (const o of own) {
      const rid = readDateValue(first(o, "RECURRENCE-ID") as Prop, zones);
      if (rid) replaced.set(occKey(rid.wall, rid.zone), o);
    }
    const spread = expand(read.wall, rrule.value, read.zone, from, to, focus);
    const walls = spread?.walls ?? null;
    if (!walls || spread?.cut) repeatsCut++;
    const list = walls ?? [read.wall];
    let stop = false;
    for (const wall of list) {
      const key = occKey(wall, read.zone);
      if (exdates.has(key)) continue;
      const override = replaced.get(key);
      let event: IcsEvent | null;
      if (override) {
        const o = readEvent(override, zones);
        event = o ? o.event : null; // a cancelled instance is dropped
      } else event = shift(read, wall);
      if (!event) continue;
      if (!push({ ...event, uid: `${uid}#${key}` })) {
        stop = true;
        break;
      }
    }
    if (stop) break;
  }
  return { events: out, skipped, repeatsCut, truncated, outside };
}

function first(e: RawEvent, name: string): Prop | undefined {
  return e.props.find((p) => p.name === name);
}

/** An occurrence's identity: its start as a UTC instant (or day for a DATE). */
function occKey(wall: Wall, zone: Zone): string {
  return wall.minutes === null ? wall.day.replace(/-/g, "") : utcStamp(zone(wall));
}

interface ReadEvent {
  uid: string;
  event: IcsEvent;
  wall: Wall;
  zone: Zone;
  /** Length in ms for timed events, in days for all-day events. */
  length: number;
}

function readEvent(raw: RawEvent, zones: Map<string, Zone>): ReadEvent | null {
  const status = first(raw, "STATUS")?.value.trim().toUpperCase();
  if (status === "CANCELLED") return null;
  const startProp = first(raw, "DTSTART");
  if (!startProp) return null;
  const start = readDateValue(startProp, zones);
  if (!start) return null;
  const endProp = first(raw, "DTEND");
  const end = endProp ? readDateValue(endProp, zones) : null;
  const dur = first(raw, "DURATION");
  const uid = first(raw, "UID")?.value.trim() ?? "";
  const title = clean(unescapeText(first(raw, "SUMMARY")?.value ?? "")).slice(0, 300) || "(no title)";
  const description = clean(stripCredit(unescapeText(first(raw, "DESCRIPTION")?.value ?? ""))).slice(0, 2000) || undefined;
  const location = clean(unescapeText(first(raw, "LOCATION")?.value ?? "")).slice(0, 300) || undefined;
  let length: number;
  if (start.wall.minutes === null) {
    // All day: DTEND is exclusive; no DTEND means one day.
    let days = 1;
    if (end && end.wall.minutes === null) days = Math.round((Date.parse(end.wall.day) - Date.parse(start.wall.day)) / DAY);
    else if (dur) days = Math.round((durationMs(dur.value) ?? DAY) / DAY);
    length = Math.max(1, Math.min(days, 366));
  } else {
    let ms = 0;
    if (end && end.wall.minutes !== null) ms = end.zone(end.wall) - start.zone(start.wall);
    else if (dur) ms = durationMs(dur.value) ?? 0;
    length = Math.max(0, Math.min(ms, 366 * DAY));
  }
  const base = { uid, title, description, location };
  const event = build(base, start.wall, start.zone, length);
  return { uid, event, wall: start.wall, zone: start.zone, length };
}

function build(base: { uid: string; title: string; description?: string; location?: string }, wall: Wall, zone: Zone, length: number): IcsEvent {
  const tidy = <T extends object>(o: T) => {
    for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k];
    return o;
  };
  if (wall.minutes === null) return tidy({ ...base, start: wall.day, end: addDays(wall.day, length - 1) });
  const startMs = zone(wall);
  const s = toNepal(startMs);
  // An event that ends exactly at midnight ends on the day before.
  const e = toNepal(startMs + Math.max(length, 0) - (length > 0 ? 60_000 : 0));
  const endTime = toNepal(startMs + length).time;
  return tidy({ ...base, start: s.day, end: e.day < s.day ? s.day : e.day, time: s.time, endTime: length > 0 ? endTime : undefined });
}

function shift(read: ReadEvent, wall: Wall): IcsEvent {
  return build(read.event, wall, read.zone, read.length);
}

// ─── Repeats (RRULE) ─────────────────────────────────────────────────────

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
/** The most dates one repeating event may add. */
const MAX_REPEATS = 1000;

/**
 * Spreads a repeating event over its dates (RFC 5545 §3.3.10), in its own
 * wall time, so a weekly meeting keeps its clock time across daylight
 * changes. FREQ DAILY to YEARLY with INTERVAL, COUNT, UNTIL, BYDAY (with
 * an ordinal for MONTHLY and YEARLY), BYMONTHDAY and BYMONTH. Returns null
 * for any other rule part, so only the first date is kept and the reader
 * is told.
 */
export function expandRule(startDay: string, rule: string, from: string, to: string, focus?: string): string[] | null {
  const spread = expand({ day: startDay, minutes: null }, rule, nepalZone, from, to, focus ?? from);
  return spread && spread.walls.map((w) => w.day);
}

/** How many dates a repeat is spread over before MAX_REPEATS are picked from them. */
const MAX_GENERATED = 50_000;

function expand(start: Wall, rule: string, zone: Zone, from: string, to: string, focus: string): { walls: Wall[]; cut: boolean } | null {
  const parts: Record<string, string> = {};
  for (const p of rule.trim().split(";")) {
    const eq = p.indexOf("=");
    if (eq > 0) parts[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).toUpperCase();
  }
  const known = new Set(["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "WKST"]);
  if (Object.keys(parts).some((k) => !known.has(k))) return null;
  const freq = parts.FREQ;
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return null;
  const interval = Math.max(1, Number(parts.INTERVAL ?? 1) || 1);
  const count = parts.COUNT ? Number(parts.COUNT) : Infinity;
  if (Number.isNaN(count)) return null;
  let until = "9999-12-31";
  /** A date-time UNTIL, as an instant: each date's own start is compared with it. */
  let untilMs = Infinity;
  if (parts.UNTIL) {
    const u = readDateValue({ name: "UNTIL", params: {}, value: parts.UNTIL }, new Map());
    if (!u) return null;
    if (u.wall.minutes === null) until = u.wall.day;
    else {
      // A floating UNTIL is in the event's own zone; one with Z is UTC.
      untilMs = /Z$/i.test(parts.UNTIL) ? u.zone(u.wall) : zone(u.wall);
      until = addDays(toNepal(untilMs).day, 1); // a coarse bound; untilMs decides
    }
  }
  const byDay: { n: number; wd: number }[] = [];
  if (parts.BYDAY) {
    for (const d of parts.BYDAY.split(",")) {
      const m = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(d);
      if (!m) return null;
      byDay.push({ n: m[1] ? Number(m[1]) : 0, wd: WEEKDAYS.indexOf(m[2]) });
    }
  }
  const byMonthDay = parts.BYMONTHDAY ? parts.BYMONTHDAY.split(",").map(Number) : [];
  const byMonth = parts.BYMONTH ? parts.BYMONTH.split(",").map(Number) : [];
  if (byMonthDay.some((n) => !n || Math.abs(n) > 31) || byMonth.some((n) => !(n >= 1 && n <= 12))) return null;
  if (byDay.some((d) => d.n !== 0) && !(freq === "MONTHLY" || freq === "YEARLY")) return null;

  const [sy, sm, sd] = start.day.split("-").map(Number);
  const startWd = new Date(start.day + "T00:00:00Z").getUTCDay();
  const wkst = WEEKDAYS.indexOf(parts.WKST ?? "MO");
  const out: Wall[] = [];
  let produced = 0;
  const lastDay = until < to ? until : to;

  // Each period's candidate days, sorted; filters applied after.
  const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dayStr = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
  const monthDays = (y: number, m: number): number[] => {
    const len = daysInMonth(y, m);
    let days: number[];
    if (byDay.length) {
      days = [];
      for (const { n, wd } of byDay) {
        const all: number[] = [];
        for (let d = 1; d <= len; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === wd) all.push(d);
        if (n === 0) days.push(...all);
        else {
          const pick = n > 0 ? all[n - 1] : all[all.length + n];
          if (pick) days.push(pick);
        }
      }
      if (byMonthDay.length) days = days.filter((d) => byMonthDay.some((n) => (n > 0 ? n : len + n + 1) === d));
    } else if (byMonthDay.length) {
      days = byMonthDay.map((n) => (n > 0 ? n : len + n + 1)).filter((d) => d >= 1 && d <= len);
    } else days = sd <= len ? [sd] : []; // a 31st skips shorter months (RFC)
    return [...new Set(days)].sort((a, b) => a - b);
  };

  for (let period = 0; period < 100_000; period++) {
    let candidates: string[] = [];
    if (freq === "DAILY") {
      const day = addDays(start.day, period * interval);
      const [, m] = day.split("-").map(Number);
      const wd = new Date(day + "T00:00:00Z").getUTCDay();
      if ((!byMonth.length || byMonth.includes(m)) && (!byDay.length || byDay.some((b) => b.wd === wd)) && (!byMonthDay.length || byMonthDay.includes(Number(day.slice(8))))) candidates = [day];
    } else if (freq === "WEEKLY") {
      const weekStart = addDays(start.day, -((startWd - wkst + 7) % 7) + period * 7 * interval);
      const wds = byDay.length ? byDay.map((b) => b.wd) : [startWd];
      candidates = wds.map((wd) => addDays(weekStart, (wd - wkst + 7) % 7)).sort();
      if (byMonth.length) candidates = candidates.filter((d) => byMonth.includes(Number(d.slice(5, 7))));
    } else if (freq === "MONTHLY") {
      const total = sm - 1 + period * interval;
      const y = sy + Math.floor(total / 12);
      const m = (total % 12) + 1;
      if (!byMonth.length || byMonth.includes(m)) candidates = monthDays(y, m).map((d) => dayStr(y, m, d));
    } else {
      const y = sy + period * interval;
      const months = byMonth.length ? byMonth : [sm];
      for (const m of months) {
        if (!byDay.length && !byMonthDay.length) {
          if (sd <= daysInMonth(y, m)) candidates.push(dayStr(y, m, sd));
        } else candidates.push(...monthDays(y, m).map((d) => dayStr(y, m, d)));
      }
      candidates.sort();
    }
    let ended = false;
    for (const day of candidates) {
      if (day < start.day) continue;
      if (day > lastDay || produced >= count || zone({ day, minutes: start.minutes ?? 0 }) > untilMs) {
        ended = true;
        break;
      }
      produced++;
      if (day >= addDays(from, -366)) out.push({ day, minutes: start.minutes });
      if (out.length >= MAX_GENERATED) {
        ended = true;
        break;
      }
    }
    if (ended) break;
    // Stop once periods are past the window, even with no candidates in them.
    const periodStart = freq === "DAILY" ? addDays(start.day, period * interval) : freq === "WEEKLY" ? addDays(start.day, period * 7 * interval) : freq === "MONTHLY" ? dayStr(sy + Math.floor((sm - 1 + period * interval) / 12), ((sm - 1 + period * interval) % 12) + 1, 1) : dayStr(sy + period * interval, 1, 1);
    if (periodStart > lastDay) break;
  }
  if (out.length <= MAX_REPEATS) return { walls: out, cut: false };
  // Too many to keep: the MAX_REPEATS dates from a little before `focus` on.
  const idx = out.findIndex((w) => w.day >= addDays(focus, -60));
  const begin = Math.min(idx === -1 ? out.length : idx, out.length - MAX_REPEATS);
  return { walls: out.slice(begin, begin + MAX_REPEATS), cut: true };
}
