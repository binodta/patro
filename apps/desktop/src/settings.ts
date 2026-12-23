/** The reader's choices, kept on this computer only. */
import type { Locale } from "@patro/core";

export interface Settings {
  lang: Locale;
  theme: "system" | "light" | "dark";
  /** The day alone, or with its month. */
  size: "day" | "month";
  /** On the desktop under other windows, or over them. */
  place: "desktop" | "top";
}

const KEY = "patro-widget";
const defaults: Settings = { lang: "ne", theme: "system", size: "month", place: "desktop" };
const allowed: { [K in keyof Settings]: readonly Settings[K][] } = {
  lang: ["ne", "en"],
  theme: ["system", "light", "dark"],
  size: ["day", "month"],
  place: ["desktop", "top"],
};

/** What was saved; anything missing or unknown is the default. */
export function loadSettings(): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    // Unreadable: start again from the defaults.
  }
  const pick = <K extends keyof Settings>(key: K): Settings[K] =>
    allowed[key].includes(saved[key] as Settings[K]) ? (saved[key] as Settings[K]) : defaults[key];
  return { lang: pick("lang"), theme: pick("theme"), size: pick("size"), place: pick("place") };
}

export function saveSettings(settings: Settings) {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
