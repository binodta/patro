// Writes 400bc.com's service worker (.arch/0022) after both sites are built:
// pwa/sw.js, with the list of files to keep on install, to
// apps/tools/dist/sw.js, which the image serves at /sw.js.
//   node pwa/build.mjs        (the root `npm run build` runs it last)
//
// On install it keeps every hashed script and stylesheet under 200 KB (each
// page's, so a page saved later works offline; pictures are kept when shown), the fonts and icons,
// range.json and this BS year's and the next's events, and the core pages in
// both languages. Larger assets (the PDF tools' libraries) are kept when
// first used. VERSION is a hash of all of that but the pages, whose HTML
// changes every day and is refreshed as it is read, so a reader's browser
// installs a new worker only when the code or the data changes.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const web = `${root}apps/web/dist/`;
const tools = `${root}apps/tools/dist/`;
const MAX_ASSET = 200 * 1024;

/** The built file a served path comes from. */
function file(path) {
  const [dist, rest] = path === "/calendar" || path.startsWith("/calendar/") ? [web, path.slice("/calendar".length)] : [tools, path];
  const name = rest.replace(/^\//, "");
  if (name === "") return `${dist}index.html`;
  if (/\.[a-z0-9]+$/i.test(name)) return dist + name;
  return `${dist}${name}/index.html`;
}

const assets = (dir, served) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /\.(m?js|css)$/.test(f) && statSync(dir + f).size <= MAX_ASSET)
        .sort()
        .map((f) => served + f)
    : [];

// This BS year, from range.json's month starts (plain date comparison, as
// every client does: CLAUDE.md), in Nepal's time (+05:45).
const range = JSON.parse(readFileSync(`${web}data/range.json`, "utf8"));
const nepalToday = new Date(Date.now() + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
const year = Math.max(...Object.entries(range.years).filter(([, months]) => months[0].start_ad <= nepalToday).map(([y]) => Number(y)));
const events = [year, year + 1].map((y) => `/calendar/data/events/${y}.json`).filter((p) => existsSync(file(p)));

const files = [
  ...assets(`${web}_astro/`, "/calendar/_astro/"),
  ...assets(`${tools}_astro/`, "/_astro/"),
  ...readdirSync(`${web}fonts/`).filter((f) => f.endsWith(".woff2")).map((f) => `/calendar/fonts/${f}`),
  "/calendar/favicon.svg",
  "/icons/icon-192.png",
  "/manifest.webmanifest",
  "/manifest-en.webmanifest",
  "/calendar/data/range.json",
  ...events,
];
const pages = [
  "/calendar",
  "/calendar/en",
  "/calendar/converter",
  "/calendar/en/converter",
  "/calendar/festivals",
  "/calendar/en/festivals",
  "/calendar/404.html",
  "/calendar/en/404.html",
  "/",
  "/en",
  "/about",
  "/about/en",
  "/404.html",
];

for (const path of [...files, ...pages]) {
  if (!existsSync(file(path))) throw new Error(`pwa/build.mjs: ${path} is not built (${file(path)})`);
}

const template = readFileSync(`${root}pwa/sw.js`, "utf8");
const hash = createHash("sha256").update(template);
for (const path of files) hash.update(path).update(readFileSync(file(path)));
const version = hash.digest("hex").slice(0, 12);

const precache = [...files, ...pages];
writeFileSync(
  `${tools}sw.js`,
  template.replace("__VERSION__", version).replace("__PRECACHE__", JSON.stringify(precache, null, 1)),
);
const bytes = precache.reduce((n, p) => n + statSync(file(p)).size, 0);
console.log(`pwa: sw.js ${version}, ${precache.length} files to keep (${(bytes / 1024).toFixed(0)} KB before compression)`);
