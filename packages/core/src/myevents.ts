/**
 * A reader's own events, kept on their device and nowhere else (.arch/0024).
 * The .ics tool (apps/tools, /ics) writes them; the calendar's month grid
 * (apps/web) shows them, from the same localStorage, since both are on
 * 400bc.com. Nothing here leaves the device.
 */
import { type IcsEvent } from "./ics";

export const MY_EVENTS_KEY = "patro.events";
/** The most events kept, imported repeats included: a few hundred KB at most. */
export const MY_EVENTS_MAX = 3000;

export interface MyEvent extends IcsEvent {
  /** Events made together, as one "every year" entry, share a series id. */
  series?: string;
  /** Whether it was imported from a file or a link, rather than typed here. */
  imported?: boolean;
  /** Leave the reader takes: counted against their yearly leave days. */
  leave?: boolean;
  /** A reminder the day before, at 8 in the morning Nepal time (the Android app). */
  remind?: boolean;
}

interface Stored {
  v: 1;
  events: MyEvent[];
}

const dayRe = /^\d{4}-\d{2}-\d{2}$/;
const day = { test: (s: string) => dayRe.test(s) && new Date(Date.parse(s + "T00:00:00Z") || 0).toISOString().startsWith(s) };
const time = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Only well-formed events survive a read: the store is the reader's, but it may be old or edited. */
export function cleanEvents(list: unknown): MyEvent[] {
  if (!Array.isArray(list)) return [];
  const out: MyEvent[] = [];
  for (const e of list) {
    if (!e || typeof e !== "object") continue;
    const o = e as Record<string, unknown>;
    if (typeof o.uid !== "string" || typeof o.title !== "string" || typeof o.start !== "string" || typeof o.end !== "string") continue;
    if (!day.test(o.start) || !day.test(o.end) || o.end < o.start) continue;
    const ev: MyEvent = { uid: o.uid.slice(0, 200), title: o.title.slice(0, 300), start: o.start, end: o.end };
    if (typeof o.time === "string" && time.test(o.time)) ev.time = o.time;
    if (ev.time && typeof o.endTime === "string" && time.test(o.endTime)) ev.endTime = o.endTime;
    if (typeof o.description === "string" && o.description) ev.description = o.description.slice(0, 2000);
    if (typeof o.location === "string" && o.location) ev.location = o.location.slice(0, 300);
    if (typeof o.series === "string" && o.series) ev.series = o.series.slice(0, 100);
    if (o.imported === true) ev.imported = true;
    if (o.leave === true) ev.leave = true;
    if (o.remind === true) ev.remind = true;
    out.push(ev);
    if (out.length >= MY_EVENTS_MAX) break;
  }
  return out;
}

/** Reads the stored value (null when there is none). */
export function readMyEvents(raw: string | null): MyEvent[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as Partial<Stored>;
    return data && data.v === 1 ? sortEvents(cleanEvents(data.events)) : [];
  } catch {
    return [];
  }
}

export function serializeMyEvents(events: MyEvent[]): string {
  return JSON.stringify({ v: 1, events: sortEvents(cleanEvents(events)) } satisfies Stored);
}

export function sortEvents<T extends IcsEvent>(events: T[]): T[] {
  return [...events].sort((a, b) => a.start.localeCompare(b.start) || (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
}

/**
 * Adds events, replacing any with the same uid (a second import of one file
 * updates it). Past MY_EVENTS_MAX, the events that ended longest ago go
 * first, never the ones being added; `dropped` says how many went.
 */
export function mergeEvents(existing: MyEvent[], incoming: MyEvent[]): { events: MyEvent[]; added: number; updated: number; dropped: number } {
  const byUid = new Map(cleanEvents(existing).map((e) => [e.uid, e]));
  const fresh = new Set<string>();
  let added = 0;
  let updated = 0;
  for (const e of cleanEvents(incoming)) {
    if (byUid.has(e.uid)) updated++;
    else added++;
    byUid.set(e.uid, e);
    fresh.add(e.uid);
  }
  let all = [...byUid.values()];
  let dropped = 0;
  if (all.length > MY_EVENTS_MAX) {
    const old = all.filter((e) => !fresh.has(e.uid)).sort((a, b) => a.end.localeCompare(b.end));
    const go = new Set(old.slice(0, all.length - MY_EVENTS_MAX).map((e) => e.uid));
    dropped = go.size;
    all = all.filter((e) => !go.has(e.uid)).slice(0, MY_EVENTS_MAX);
  }
  return { events: sortEvents(all), added, updated, dropped };
}

/** The events on each AD day from `first` to `last` (inclusive), keyed by day. */
export function eventsByDay(events: MyEvent[], first: string, last: string): Map<string, MyEvent[]> {
  const out = new Map<string, MyEvent[]>();
  for (const e of events) {
    if (e.end < first || e.start > last) continue;
    let d = e.start < first ? first : e.start;
    const stop = e.end > last ? last : e.end;
    for (let i = 0; d <= stop && i < 400; i++) {
      out.set(d, [...(out.get(d) ?? []), e]);
      d = new Date(Date.parse(d + "T00:00:00Z") + 86_400_000).toISOString().slice(0, 10);
    }
  }
  return out;
}

// ─── Leave ───
export const LEAVE_KEY = "patro.leave";

export interface LeaveSettings {
  /** Leave days a year. */
  days: number;
  /** The BS month the leave year starts in: 1 (Baisakh) or 4 (Shrawan, the fiscal year). */
  startMonth: number;
}

export function readLeave(raw: string | null): LeaveSettings | null {
  try {
    const o = JSON.parse(raw ?? "null") as Partial<LeaveSettings> | null;
    if (!o || typeof o.days !== "number" || !(o.days > 0 && o.days <= 366)) return null;
    return { days: Math.round(o.days * 2) / 2, startMonth: o.startMonth === 4 ? 4 : 1 };
  } catch {
    return null;
  }
}

/**
 * Leave days taken from `first` to `last` (AD days, inclusive): each day of a
 * leave event counts once, however many events cover it, unless `off` says it
 * is a day off anyway (a Saturday or a public holiday), which no office counts.
 */
export function leaveDaysUsed(events: MyEvent[], first: string, last: string, off: (adDay: string) => boolean = () => false): number {
  const days = new Set<string>();
  for (const [day] of eventsByDay(events.filter((e) => e.leave), first, last)) if (!off(day)) days.add(day);
  return days.size;
}

// ─── Share links ─────────────────────────────────────────────────────────
// A link that carries events in its fragment (after #), which browsers never
// send to a server: the events go from one reader's device to another's in
// the link itself, and 400bc.com never sees them.

/** The fields a link carries, short-named to keep links short. */
type Packed = [title: string, start: string, end: string, time?: string, endTime?: string, description?: string, location?: string];

const toBase64Url = (bytes: Uint8Array) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromBase64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

/** The most events a link carries: a chat app cuts very long links. */
export const LINK_MAX = 60;

/** A link's fragment for these events: `e=` and base64url of the JSON. */
export function packEvents(events: IcsEvent[]): string {
  const packed: Packed[] = events.slice(0, LINK_MAX).map((e) => {
    const p: Packed = [e.title, e.start, e.end === e.start ? "" : e.end, e.time ?? "", e.endTime ?? "", e.description ?? "", e.location ?? ""];
    while (p.length > 3 && !p[p.length - 1]) p.pop();
    return p;
  });
  return "e=" + toBase64Url(new TextEncoder().encode(JSON.stringify(packed)));
}

/**
 * Reads a link's fragment back into events, each with a uid made from its
 * content, so opening the same link twice does not add them twice. Anything
 * malformed is dropped: a link is someone else's text.
 */
export function unpackEvents(fragment: string): IcsEvent[] {
  const m = /(?:^#?|&)e=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!m || m[1].length > 40_000) return [];
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromBase64Url(m[1])));
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: IcsEvent[] = [];
  for (const p of data.slice(0, LINK_MAX)) {
    if (!Array.isArray(p) || p.some((x) => typeof x !== "string")) continue;
    const [title, start, endRaw, t, et, description, location] = p as string[];
    const end = endRaw || start;
    const e: Record<string, string> = { title: (title ?? "").trim().slice(0, 300), start, end };
    if (t) e.time = t;
    if (t && et) e.endTime = et;
    if (description) e.description = description.slice(0, 2000);
    if (location) e.location = location.slice(0, 300);
    e.uid = `link-${hash(JSON.stringify([e.title, start, end, t ?? "", et ?? ""]))}@400bc.com`;
    out.push(e as unknown as IcsEvent);
  }
  return cleanEvents(out);
}

/** A short, stable hash (FNV-1a, 32-bit) for uids. */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
