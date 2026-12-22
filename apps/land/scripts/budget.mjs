// Fails the build when a land page goes over its byte budget, gzipped: the
// HTML with its scripts and stylesheets (Astro inlines small ones). Same
// limits as the calendar's tool pages (.arch/0001 §3b): 30 KB of JS, 150 KB
// for the first view.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const KB = 1024;
const pages = ["index.html", "en/index.html", "ropani-to-square-feet/index.html", "en/bigha-to-kattha/index.html"];
const gz = (s) => gzipSync(s).length;
const local = (url) => url.replace(/^\/land\//, "");
let fail = false;
for (const page of pages) {
  const html = readFileSync(dist + page, "utf8");
  const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => readFileSync(dist + local(m[1])));
  const styles = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => readFileSync(dist + local(m[1])));
  const inline = [...html.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("");
  const js = scripts.reduce((n, s) => n + gz(s), 0) + (inline ? gz(inline) : 0);
  const first = gz(html) + scripts.reduce((n, s) => n + gz(s), 0) + styles.reduce((n, s) => n + gz(s), 0);
  const ok = js <= 30 * KB && first <= 150 * KB;
  if (!ok) fail = true;
  console.log(`${ok ? "ok  " : "FAIL"}  /land/${page.replace(/index\.html$/, "")}  js ${(js / KB).toFixed(1)} KB (max 30), first view ${(first / KB).toFixed(1)} KB (max 150)`);
}
process.exit(fail ? 1 : 0);
