// Cloudflare Pages answers a missing path with the nearest 404.html up the
// tree, so the English one must be dist/en/404.html. Astro's directory format
// writes it as dist/en/404/index.html, so it is moved here.
//
// Every page's CSS is inlined (astro.config.mjs), so a page paints from its
// HTML alone. The about 14,000 day, month and year pages under /<year> are
// the exception: inlined, each would carry its own copy (about 16 KB), some
// 200 MB on disk and 80 MB more in each deploy. Here their CSS goes back
// into one shared file per distinct stylesheet (in practice a handful),
// which a reader's browser keeps after the first page (.arch/0027).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const BASE = "/calendar";

renameSync(`${dist}en/404/index.html`, `${dist}en/404.html`);
rmSync(`${dist}en/404`, { recursive: true });

/** Every index.html under a year directory, both languages, but not a
 * year's holiday list, a page readers land on and leave. */
function* yearPages(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === "holidays") continue;
      yield* yearPages(`${path}/`);
    } else if (entry.name === "index.html") yield path;
  }
}
const roots = [dist, `${dist}en/`];
const shared = new Map();
let pages = 0;
for (const root of roots) {
  for (const year of readdirSync(root).filter((n) => /^\d{4}$/.test(n))) {
    for (const file of yearPages(`${root}${year}/`)) {
      const html = readFileSync(file, "utf8");
      const end = html.indexOf("</head>");
      const head = html.slice(0, end);
      const styles = [...head.matchAll(/<style>([\s\S]*?)<\/style>/g)];
      if (styles.length === 0) continue;
      const css = styles.map((m) => m[1]).join("\n");
      const hash = createHash("sha256").update(css).digest("base64url").slice(0, 10);
      const name = `_astro/page.${hash}.css`;
      if (!shared.has(name)) {
        writeFileSync(`${dist}${name}`, css);
        shared.set(name, 0);
      }
      shared.set(name, shared.get(name) + 1);
      let first = true;
      const newHead = head.replace(/<style>[\s\S]*?<\/style>/g, () => {
        if (!first) return "";
        first = false;
        return `<link rel="stylesheet" href="${BASE}/${name}">`;
      });
      writeFileSync(file, newHead + html.slice(end));
      pages++;
    }
  }
}
console.log(`after-build: ${pages} year, month and day pages share ${shared.size} stylesheet(s): ${[...shared].map(([n, c]) => `${n} (${c})`).join(", ")}`);
