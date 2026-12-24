/**
 * /alerts: the early warnings and the disaster record of BIPAD, the
 * government's disaster information portal (bipadportal.gov.np), read the
 * same way at build time and in the browser (from this site's own cached
 * proxies /api/alerts and /api/incidents, .arch/0014). The titles and
 * descriptions are BIPAD's, passed through as published; this file only
 * sorts them by time.
 */
import { nepalDate } from "../prices/prices.ts";

/** BIPAD's own category of a warning (its `referenceType`). */
export type Kind = "river" | "rain" | "road" | "fire" | "pollution" | "other";
const KINDS: Kind[] = ["river", "rain", "road", "fire", "pollution"];

export interface Alert {
  id: number;
  kind: Kind;
  title: string;
  titleNe: string;
  /** BIPAD's details, verbatim: "Basin:Babai\nWarning level:4.5". */
  description: string;
  /** Epoch ms. */
  started: number;
  /** Epoch ms, or null when BIPAD gives no end. */
  expires: number | null;
}

export interface Incident {
  id: number;
  title: string;
  titleNe: string;
  /** The Nepal day it happened, "2026-12-24". */
  day: string;
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const instant = (v: unknown) => {
  const t = typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? t : null;
};

function rows(json: unknown, what: string): Record<string, unknown>[] {
  const results = (json as { results?: unknown })?.results;
  if (!Array.isArray(results)) throw new Error(`${what}: no results`);
  return results as Record<string, unknown>[];
}

/** BIPAD's alert list. Throws on a shape it does not know; an empty list is an answer. */
export function parseAlerts(json: unknown): Alert[] {
  const out: Alert[] = [];
  for (const r of rows(json, "alerts")) {
    const title = text(r.title);
    const started = instant(r.startedOn) ?? instant(r.createdOn);
    if (!title || started === null) continue;
    const kind = KINDS.find((k) => k === r.referenceType) ?? "other";
    out.push({ id: Number(r.id), kind, title, titleNe: text(r.titleNe), description: text(r.description), started, expires: instant(r.expireOn) });
  }
  return out;
}

/** BIPAD's incident list. */
export function parseIncidents(json: unknown): Incident[] {
  const out: Incident[] = [];
  for (const r of rows(json, "incidents")) {
    const title = text(r.title);
    const on = instant(r.incidentOn);
    const reported = instant(r.reportedOn);
    // A day after the report is a typing slip: the report's day is then the
    // latest the incident can be.
    const at = on !== null && (reported === null || on <= reported) ? on : reported;
    if (!title || at === null) continue;
    out.push({ id: Number(r.id), title, titleNe: text(r.titleNe), day: nepalDate(new Date(at).toISOString()) });
  }
  return out;
}

const HOUR = 3_600_000;
/** A warning with no stated end counts as in force this long after it starts. */
export const NO_END = 24 * HOUR;
/** Warnings that have ended are listed for this long. */
export const RECENT = 7 * 24 * HOUR;

export interface Sorted {
  /** Warnings in force now, newest first: floods, rain, roads, fire. */
  now: Alert[];
  /** Air quality alerts of the last day, one per place, newest first. */
  air: Alert[];
  /** Warnings that ended in the last week, one per place and kind. */
  ended: Alert[];
}

const inForce = (a: Alert, now: number) => a.started <= now && (a.expires !== null ? a.expires > now : now - a.started < NO_END);

/**
 * Sorts BIPAD's list for the page. A warning is in force until its stated end;
 * one with no end, for its first day only, so a flood warning BIPAD never
 * closed does not stay "in force" for months. BIPAD often repeats a warning
 * for the same place as the river rises and falls: the newest stands for all.
 */
export function sortAlerts(alerts: Alert[], now: number): Sorted {
  const newest = [...alerts].sort((a, b) => b.started - a.started);
  const seen = new Set<string>();
  const out: Sorted = { now: [], air: [], ended: [] };
  for (const a of newest) {
    if (a.started > now) continue;
    const key = `${a.kind}|${a.title}`;
    if (seen.has(key)) continue;
    if (a.kind === "pollution") {
      if (inForce(a, now)) (seen.add(key), out.air.push(a));
    } else if (inForce(a, now)) {
      seen.add(key);
      out.now.push(a);
    } else if (now - (a.expires ?? a.started) < RECENT) {
      seen.add(key);
      out.ended.push(a);
    }
  }
  return out;
}

/** BIPAD's description lines, "Basin:Babai", as label and value; blank values dropped. */
export function details(description: string): [string, string][] {
  const out: [string, string][] = [];
  for (const line of description.split("\n")) {
    const at = line.indexOf(":");
    const label = at === -1 ? "" : line.slice(0, at).trim();
    const value = (at === -1 ? line : line.slice(at + 1)).trim();
    if (value && !["none", "null", "nan", "-"].includes(value.toLowerCase())) out.push([label, value]);
  }
  return out;
}
