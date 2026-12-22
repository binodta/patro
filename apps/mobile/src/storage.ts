/**
 * What the app keeps on the device, under <document>/patro/ (on Android the
 * app's filesDir, which the widget reads too; .arch/0004):
 *
 *   settings.json            {"lang": "ne" | "en"}
 *   data/current.json        {"version", "base"}: the downloaded set in use
 *   data/<version>/          a verified copy of manifest.json, range.json, events/
 *   data/checked.json        {"at"}: when the last update check finished
 *
 * Every read here falls back quietly: a missing or broken file means the
 * default language or the bundled data, never an error on screen.
 */
import type { Locale } from "@patro/core";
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

export function savedLang(): Locale {
  const settings = readJSON<{ lang?: string }>(patroFile("settings.json"));
  return settings?.lang === "en" ? "en" : "ne";
}

export function saveLang(lang: Locale): void {
  try {
    writeJSONAtomic(patroFile("settings.json"), { lang });
  } catch {
    // The choice then lasts until the app closes.
  }
}
