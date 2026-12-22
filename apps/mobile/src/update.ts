/**
 * Data updates without an app release (.arch/0001 §7, .arch/0004). At most
 * once a day, the app fetches manifest.json from the site. If it names a set
 * other than the one in use, every file is downloaded into data/<version>.part,
 * checked against its sha256 and its schema, and only then made current by
 * renaming the folder and rewriting current.json whole. A reader sees the old
 * set or the new one, never a mix. Any failure keeps the current data and
 * says nothing; the next check tries again.
 */
import { Directory, File } from "expo-file-system";
import { reloadWidget } from "../modules/patro-widget";
import { bundledVersion, dataVersion, type Current, type Manifest } from "./data";
import { patroDir, patroFile, readJSON, writeJSONAtomic } from "./storage";

/** The site serves data/ under /data/. In development, the local dev server (adb reverse tcp:4321). */
const BASE = __DEV__ ? "http://localhost:4321/calendar/data/" : "https://400bc.com/calendar/data/";
const DAY = 24 * 60 * 60 * 1000;
const TIMEOUT = 10_000;
const RETRIES = 3;

let running = false;

/** Checks for new data if the last check was over a day ago. Returns true if a new set was installed. */
export async function checkForUpdate(now = Date.now()): Promise<boolean> {
  if (running) return false;
  const checked = readJSON<{ at: number }>(patroFile("data", "checked.json"));
  if (checked && now - checked.at < DAY && now >= checked.at) return false;
  running = true;
  try {
    return await update();
  } catch {
    return false;
  } finally {
    // A failed check counts too: the next try is tomorrow, not every time
    // the app comes back. Data changes yearly, so a day's wait costs nothing.
    try {
      writeJSONAtomic(patroFile("data", "checked.json"), { at: now });
    } catch {}
    running = false;
  }
}

async function update(): Promise<boolean> {
  const manifest = JSON.parse(await get("manifest.json", (r) => r.text())) as Manifest;
  if (manifest.schema !== 1 || !/^[0-9a-f]{16}$/.test(manifest.version)) return false;
  const current = readJSON<Current>(patroFile("data", "current.json"));
  const inUse = current?.base === bundledVersion ? current.version : bundledVersion;
  if (manifest.version === inUse || manifest.version === dataVersion) return false;
  if (manifest.version === bundledVersion) {
    // The site went back to what this build ships: drop the downloaded set.
    patroFile("data", "current.json").delete();
    cleanUp(null);
    reloadWidget();
    return true;
  }

  const part = patroDir("data", `${manifest.version}.part`);
  if (part.exists) part.delete();
  part.create({ intermediates: true });
  try {
    await download(manifest, part);
  } catch (error) {
    part.delete();
    throw error;
  }

  const dir = patroDir("data", manifest.version);
  if (dir.exists) dir.delete();
  part.rename(manifest.version);
  writeJSONAtomic(patroFile("data", "current.json"), { version: manifest.version, base: bundledVersion } satisfies Current);
  cleanUp(manifest.version);
  reloadWidget();
  return true;
}

/** Fetches every file of the manifest into part/, checking each one's sha256 and schema. */
async function download(manifest: Manifest, part: Directory): Promise<void> {
  for (const { path, sha256 } of manifest.files) {
    if (!/^(range|events\/\d{4})\.json$/.test(path)) throw new Error(`unexpected path ${path}`);
    const file = new File(part, ...path.split("/"));
    file.parentDirectory.create({ intermediates: true, idempotent: true });
    file.writeSync(await get(path, (r) => r.arrayBuffer()));
    if ((await file.digest("SHA-256")).toLowerCase() !== sha256) throw new Error(`sha256 mismatch for ${path}`);
    const parsed = JSON.parse(file.textSync()) as { schema?: number };
    if (parsed.schema !== 1) throw new Error(`schema ${parsed.schema} in ${path}`);
  }
  new File(part, "manifest.json").writeSync(JSON.stringify(manifest));
}

/** Removes every downloaded set but the one in use (keep = null: all of them). */
function cleanUp(keep: string | null): void {
  for (const entry of patroDir("data").list()) {
    if (entry instanceof File || entry.name === keep) continue;
    try {
      entry.delete();
    } catch {
      // A set the widget is reading right now goes at the next update.
    }
  }
}

/** A GET with a 10 s timeout (body included), retried up to 3 times with jittered backoff. */
async function get<T>(path: string, read: (response: Response) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    try {
      const response = await fetch(BASE + path, { signal: controller.signal, cache: "no-store" });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      return await read(response);
    } catch (error) {
      if (attempt >= RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt * (0.5 + Math.random())));
    } finally {
      clearTimeout(timer);
    }
  }
}
