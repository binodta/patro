/**
 * The calendar data and the live Nepal day. The app does no date logic of its
 * own: it reads @patro/core over one data set, chosen once at launch:
 *
 * - a set downloaded by src/update.ts, if it was verified for this build's
 *   bundled data (current.json's "base");
 * - otherwise the set bundled into the app (scripts/bundle-data.mjs).
 *
 * An update downloaded while the app runs is used from the next launch; the
 * widget redraws with it at once.
 */
import { nepalDay, nextNepalMidnight, type EventsFile, type RangeFile } from "@patro/core";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import * as bundled from "./generated/data";
import type { Manifest } from "./plan";
import { patroDir, patroFile, readJSON } from "./storage";

interface DataSet {
  version: string;
  range: RangeFile;
  events: Record<number, EventsFile>;
}

/** current.json: which downloaded set is in use, and the bundled set it was checked against. */
export interface Current {
  version: string;
  base: string;
  /** The set's place in the order of releases; absent in a download from before 2026-12-23. */
  revision?: number;
}

export const bundledSet = { version: bundled.version, revision: bundled.revision };

/** The downloaded set, or null if there is none for this build or any file of it is unreadable. */
function downloaded(): DataSet | null {
  const current = readJSON<Current>(patroFile("data", "current.json"));
  if (!current || current.base !== bundled.version) return null;
  const dir = patroDir("data", current.version);
  const manifest = readJSON<Manifest>(patroFile("data", current.version, "manifest.json"));
  const range = readJSON<RangeFile>(patroFile("data", current.version, "range.json"));
  if (!manifest || manifest.version !== current.version || range?.schema !== 1 || !dir.exists) return null;
  const events: Record<number, EventsFile> = {};
  for (const { path } of manifest.files) {
    const year = /^events\/(\d{4})\.json$/.exec(path)?.[1];
    if (!year) continue;
    const file = readJSON<EventsFile>(patroFile("data", current.version, ...path.split("/")));
    if (file?.schema !== 1) return null;
    events[Number(year)] = file;
  }
  return { version: current.version, range, events };
}

function load(): DataSet {
  try {
    return downloaded() ?? bundled;
  } catch {
    return bundled;
  }
}

const active = load();

export const range = active.range;
export const dataVersion = active.version;

export function eventsFor(year: number): EventsFile | undefined {
  return active.events[year];
}

const lastEventYear = Math.max(...Object.keys(active.events).map(Number));

/** Whether a year with no festival data is still to come (after the last year that has it), not outside the data. */
export function eventsComing(year: number): boolean {
  return year > lastEventYear;
}

/**
 * Today's AD day in Nepal (`YYYY-MM-DD`). It turns over at Nepal midnight
 * while the app is open, and is rechecked whenever the app comes back.
 */
export function useNepalToday(): string {
  const [day, setDay] = useState(() => nepalDay(Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = Date.now();
      setDay(nepalDay(now));
      clearTimeout(timer);
      timer = setTimeout(tick, nextNepalMidnight(now) - now + 500);
    };
    tick();
    const sub = AppState.addEventListener("change", (state) => state === "active" && tick());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return day;
}
