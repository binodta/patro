// Fails the build when a tool page goes over its byte budget, gzipped: the
// HTML with its scripts and stylesheets (Astro inlines small ones). Same
// limits as the calendar's tool pages (.arch/0001 §3b): 30 KB of JS, 150 KB
// for the first view.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const KB = 1024;
const pages = [
  "index.html", "en/index.html", "about/index.html", "about/en/index.html", "privacy/index.html", "widgets/index.html", "widgets/en/index.html", "embed/date/index.html", "embed/gold/en/index.html", "embed/countdown/index.html", "embed/countdown/dashain/en/index.html", "embed/holidays/index.html", "land/index.html", "land/en/ropani-to-square-feet/index.html", "preeti/index.html", "unicode/en/index.html",
  "words/index.html", "gold/index.html", "forex/en/index.html", "fuel/index.html", "tax/index.html", "salary/en/index.html", "unicode-to-preeti/index.html", "emi/en/index.html",
  "units/index.html", "photo/index.html", "pdf/index.html", "compress/en/index.html", "pdf-form/index.html", "clipper/index.html", "clipper/en/index.html", "remit/index.html", "time/en/index.html", "nepali-date-words/index.html", "ics/index.html", "ics/en/index.html", "fuel-cost/index.html", "share/index.html", "gpa/en/index.html", "nea/index.html", "ipo/en/index.html", "cgpa/index.html", "alerts/index.html", "vehicle-tax/index.html", "bus-fare/index.html", "license/index.html", "license/en/ak/index.html", "kundali/index.html", "loksewa/index.html", "loksewa/psc-kharidar/index.html", "loksewa/en/koshi-staff-nurse/index.html", "phone-numbers/index.html", "saait/index.html", "saait/en/index.html",
];
const gz = (s) => gzipSync(s).length;
const local = (url) => url.replace(/^\//, "");
// A page's scripts and every chunk they import, each once.
const withImports = (files) => {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(dist + file, "utf8");
    const dir = file.slice(0, file.lastIndexOf("/") + 1);
    for (const m of code.matchAll(/(?:import|from)\s*["'](\.{1,2}\/[^"']+)["']/g)) visit(new URL(m[1], `http://x/${dir}`).pathname.slice(1));
  };
  files.forEach(visit);
  return [...seen];
};
let fail = false;
for (const page of pages) {
  const html = readFileSync(dist + page, "utf8");
  const scripts = withImports([...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => local(m[1]))).map((f) => readFileSync(dist + f));
  const styles = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => readFileSync(dist + local(m[1])));
  const inline = [...html.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("");
  const js = scripts.reduce((n, s) => n + gz(s), 0) + (inline ? gz(inline) : 0);
  const first = gz(html) + scripts.reduce((n, s) => n + gz(s), 0) + styles.reduce((n, s) => n + gz(s), 0);
  const ok = js <= 30 * KB && first <= 150 * KB;
  if (!ok) fail = true;
  console.log(`${ok ? "ok  " : "FAIL"}  /${page.replace(/index\.html$/, "")}  js ${(js / KB).toFixed(1)} KB (max 30), first view ${(first / KB).toFixed(1)} KB (max 150)`);
}

// Every page's meta description fits a search result (.arch/0006): Google
// cuts one at about 160 characters, mid-sentence. The home page is built
// here too, so this covers it.
const MAX_DESCRIPTION = 160;
const unescape = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
for (const entry of readdirSync(dist, { recursive: true })) {
  if (!String(entry).endsWith(".html")) continue;
  const m = readFileSync(dist + entry, "utf8").match(/<meta name="description" content="([^"]*)"/);
  const text = m ? unescape(m[1]) : "";
  if (!m || [...text].length > MAX_DESCRIPTION) {
    fail = true;
    console.log(`FAIL  /${String(entry).replace(/index\.html$/, "")}  description ${m ? `${[...text].length} characters (max ${MAX_DESCRIPTION})` : "missing"}`);
  }
}
process.exit(fail ? 1 : 0);
