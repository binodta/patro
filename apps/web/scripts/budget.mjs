// Fails the build when a page goes over the byte budget in .arch/0001 §3b,
// gzipped: JS under 30 KB on the homepage (50 KB on month pages), and under
// 150 KB for the first view (HTML, its scripts and their imports, stylesheets
// and preloaded fonts). Timing (LCP, CLS) needs a browser and is Lighthouse's
// job; bytes are checked here on every build, with no dependency.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const KB = 1024;
const pages = [
  { path: "index.html", js: 30 * KB },
  { path: "en/index.html", js: 30 * KB },
  { path: "2083/09/index.html", js: 50 * KB },
  { path: "2083/09/07/index.html", js: 50 * KB },
  { path: "festivals/index.html", js: 50 * KB },
  { path: "converter/index.html", js: 30 * KB },
  { path: "age/index.html", js: 30 * KB },
  { path: "festivals/dashain/index.html", js: 50 * KB },
  { path: "2083/holidays/index.html", js: 50 * KB },
  { path: "2083/index.html", js: 50 * KB },
];
const TOTAL = 150 * KB;

const gz = (file) => gzipSync(readFileSync(dist + file), { level: 9 }).length;

/** A script and every module it imports, by served path. */
/** dist/ holds what is served under /calendar (astro.config.mjs base). */
const local = (url) => url.replace(/^\/calendar\//, "");

function scriptClosure(src, seen = new Set()) {
  if (seen.has(src)) return seen;
  seen.add(src);
  const code = readFileSync(dist + local(src), "utf8");
  const dir = src.slice(0, src.lastIndexOf("/") + 1);
  for (const [, rel] of code.matchAll(/(?:import|from)\s*["'](\.\/[^"']+)["']/g)) {
    scriptClosure(dir + rel.slice(2), seen);
  }
  return seen;
}

let failed = false;
for (const page of pages) {
  const html = readFileSync(dist + page.path, "utf8");
  const scripts = new Set();
  for (const [, src] of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) scriptClosure(src, scripts);
  const styles = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  const fonts = [...html.matchAll(/<link[^>]*rel="preload"[^>]*href="([^"]+)"[^>]*as="font"/g)].map((m) => m[1]);
  const js = [...scripts].reduce((n, s) => n + gz(local(s)), 0);
  // Fonts are already compressed, so they count at their own size.
  const fontBytes = fonts.reduce((n, f) => n + readFileSync(dist + local(f)).length, 0);
  const total = gz(page.path) + js + styles.reduce((n, s) => n + gz(local(s)), 0) + fontBytes;
  const over = js > page.js || total > TOTAL;
  failed ||= over;
  console.log(
    `${over ? "OVER" : "ok  "}  /${page.path.replace(/index\.html$/, "")}  js ${(js / KB).toFixed(1)} KB (max ${page.js / KB}), first view ${(total / KB).toFixed(1)} KB (max ${TOTAL / KB})`,
  );
}
if (failed) process.exit(1);
