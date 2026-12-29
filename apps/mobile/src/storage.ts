/**
 * What the app keeps on the device, under <document>/patro/ (on Android the
 * app's filesDir, which the widget reads too; .arch/0004):
 *
 *   settings.json            {"lang": "ne" | "en", "theme"?: "light" | "dark", "notification"?: true,
 *                             "calendar"?: "ns" | "tibetan", "sun"?: {"city", "lat", "lon"}}
 *   data/current.json        {"version", "base", "revision"}: the downloaded set in use
 *   data/<version>/          a verified copy of manifest.json, range.json, events/
 *   data/checked.json        {"at"}: when the last update check finished
 *
 * Every read here falls back quietly: a missing or broken file means the
 * default language or the bundled data, never an error on screen.
 */
import { DEFAULT_CITY, cityById, type City, type Locale } from "@patro/core";
import { Directory, File, Paths } from "expo-file-system";

export function patroDir(...parts: string[]): Directory {
  return new Directory(Paths.document, "patro", ...parts);
}

export function patroFile(...parts: string[]): File {
  return new File(Paths.document, "patro", ...parts);
}

/** Parses a JSON file, or null if it is missing or unreadable. */
export function readJSON<T>(file: File): T | null {
  try {
    return file.exists ? (JSON.parse(file.textSync()) as T) : null;
  } catch {
    return null;
  }
}

/**
 * Writes a file whole: to a sibling first, then renamed over the old one, so
 * a reader sees the old file or the new one, never half of either.
 */
export function writeJSONAtomic(file: File, value: unknown): void {
  file.parentDirectory.create({ intermediates: true, idempotent: true });
  const part = new File(file.parentDirectory, `${file.name}.part`);
  part.writeSync(JSON.stringify(value));
  part.moveSync(file, { overwrite: true });
}

export type Theme = "light" | "dark";

interface Settings {
  lang?: string;
  /** Only once the reader chose; kept until they switch again. */
  theme?: string;
  /** Today's date in the notification bar (Android; .arch/0015). */
  notification?: boolean;
  /** The other calendar shown under the day, if any (.arch/0017). */
  calendar?: string;
  /** The city for sunrise and sunset (.arch/0026), with its place so the widget needs no list. */
  sun?: { city?: string; lat?: number; lon?: number };
}

const readSettings = (): Settings => readJSON<Settings>(patroFile("settings.json")) ?? {};

/** Changes one setting and keeps the rest. */
function saveSetting(change: Settings): void {
  try {
    writeJSONAtomic(patroFile("settings.json"), { ...readSettings(), ...change });
  } catch {
    // The choice then lasts until the app closes.
  }
}

export function savedLang(): Locale {
  return readSettings().lang === "en" ? "en" : "ne";
}

export function saveLang(lang: Locale): void {
  saveSetting({ lang });
}

/** The theme the reader chose, or null to follow the phone. */
export function savedTheme(): Theme | null {
  const { theme } = readSettings();
  return theme === "light" || theme === "dark" ? theme : null;
}

export function saveTheme(theme: Theme | null): void {
  saveSetting({ theme: theme ?? undefined });
}

/** Whether the reader turned on today's date in the notification bar. */
export function savedNotification(): boolean {
  return readSettings().notification === true;
}

export function saveNotification(on: boolean): void {
  saveSetting({ notification: on || undefined });
}

/** Another calendar the hero shows the day in: Nepal Sambat or Tibetan. */
export type OtherCalendar = "ns" | "tibetan";

/** The other calendar the reader chose to see, or null for none. */
export function savedCalendar(): OtherCalendar | null {
  const { calendar } = readSettings();
  return calendar === "ns" || calendar === "tibetan" ? calendar : null;
}

export function saveCalendar(calendar: OtherCalendar | null): void {
  saveSetting({ calendar: calendar ?? undefined });
}

/** The city the reader picked for sunrise and sunset, or Kathmandu. */
export function savedCity(): City {
  return cityById(readSettings().sun?.city);
}

/** Kathmandu is the default, so it is not written. */
export function saveCity(city: City): void {
  saveSetting({ sun: city.id === DEFAULT_CITY ? undefined : { city: city.id, lat: city.lat, lon: city.lon } });
}
