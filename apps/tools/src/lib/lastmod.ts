/**
 * When a page last changed, for the sitemaps' <lastmod> (.arch/0006): the
 * newest commit date of the files it is built from, read from git once per
 * build. apps/web/src/lib/lastmod.ts is the calendar's copy of this file.
 *
 * Search engines trust a lastmod only while it is honest, so a page's date
 * moves only when its own files change, never at every daily rebuild. With
 * no git history (git missing, or a source tarball) there is no date, and
 * the sitemap leaves lastmod out. A shallow clone dates every file at its
 * one commit; image.yml, which deploys, fetches the whole history.
 */
import { execFileSync } from "node:child_process";

let newest: Map<string, string> | null | undefined;

/** Each file's newest commit date (YYYY-MM-DD), by its path from the repo root. */
function history(): Map<string, string> | null {
  if (newest !== undefined) return newest;
  try {
    const log = execFileSync("git", ["log", "--format=%x00%cs", "--name-only", "--no-renames"], {
      encoding: "utf8",
      maxBuffer: 1 << 28,
      stdio: ["ignore", "pipe", "ignore"],
    });
    newest = new Map();
    let date = "";
    for (const line of log.split("\n")) {
      if (line.startsWith("\0")) date = line.slice(1);
      else if (line && !newest.has(line)) newest.set(line, date);
    }
  } catch {
    newest = null;
  }
  return newest;
}

/** The newest date among the files under any of these paths (from the repo root). */
export function lastChanged(...prefixes: string[]): string | undefined {
  const files = history();
  if (!files) return undefined;
  let best: string | undefined;
  for (const [file, date] of files) {
    if (prefixes.some((p) => file.startsWith(p)) && (!best || date > best)) best = date;
  }
  return best;
}

/** The latest of some dates, ignoring the missing ones. */
export const latest = (...dates: (string | undefined)[]) =>
  dates.reduce<string | undefined>((a, b) => (!b ? a : !a || b > a ? b : a), undefined);

/** One <url> entry, with its lastmod when known. */
export const urlEntry = (loc: string, lastmod?: string) =>
  `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
