// Writes root/index.html, 400bc.com's own home page (.arch/0007), a plain
// list of the tools on the domain, and root/robots.txt, which names every
// tool's sitemap. The image serves it at "/". It names this
// BS year's holiday list, so it is written on every build, which runs daily.
// No script, one stylesheet inline, the calendar's wordmark font.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const data = new URL("../../../data/", import.meta.url);
const out = fileURLToPath(new URL("../root/", import.meta.url));
const range = JSON.parse(readFileSync(new URL("range.json", data), "utf8"));

// The Nepal day (+05:45) and its BS year: the last year started by then.
const day = new Date(Date.now() + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
const year = Number(Object.keys(range.years).filter((y) => range.years[y][0].start_ad <= day).at(-1));
const deva = (n) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[d]);
const hasHolidays = existsSync(new URL(`events/${year}.json`, data));

const tools = [
  ["/converter", "मिति परिवर्तक", "Date converter", "बि.सं. ↔ ई.सं.", "BS to AD and back"],
  ["/age", "उमेर गणना", "Age calculator", "वर्ष, महिना र दिनमा", "In BS years, months and days"],
  hasHolidays && [`/${year}/holidays`, `सार्वजनिक बिदा ${deva(year)}`, `Public holidays ${year}`, "पूरा सूची", "The full list"],
  ["/festivals", "चाडपर्व", "Festivals", "दशैं, तिहार, छठ…", "Dashain, Tihar, Chhath…"],
  ["/subscribe", "आफ्नो क्यालेन्डरमा", "In your calendar app", "बिदा र चाडपर्व", "Holidays and festivals"],
].filter(Boolean);

const row = ([path, ne, en, neNote, enNote]) => `
      <li>
        <a href="/calendar${path}" lang="ne">${ne}</a>
        <span class="note" lang="ne">${neNote}</span>
        <a class="en" href="/calendar/en${path}">${en}</a>
        <span class="note">${enNote}</span>
      </li>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>400bc.com – Nepali Patro and everyday tools for Nepal</title>
  <meta name="description" content="Free tools for everyday life in Nepal, with no ads and no sign-up: Nepali Patro, the Bikram Sambat calendar with tithi, festivals and public holidays, a land area converter (ropani, aana, bigha, kattha), a BS to AD date converter and an age calculator." />
  <link rel="canonical" href="https://400bc.com/" />
  <meta name="color-scheme" content="light dark" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://400bc.com/" />
  <meta property="og:title" content="400bc.com – Nepali Patro and everyday tools for Nepal" />
  <meta property="og:description" content="The Nepali calendar with tithi, festivals and public holidays, a date converter and an age calculator. Free, no ads." />
  <meta property="og:image" content="https://400bc.com/calendar/og-en.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="/calendar/favicon.svg" type="image/svg+xml" />
  <link rel="preload" href="/calendar/fonts/patro-display-deva.woff2" as="font" type="font/woff2" crossorigin />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "400bc.com",
    url: "https://400bc.com/",
    inLanguage: ["ne", "en"],
  })}</script>
  <style>
    @font-face {
      font-family: "Patro Display";
      src: url(/calendar/fonts/patro-display-deva.woff2) format("woff2");
      font-display: swap;
    }
    :root {
      --paper: #fafaf8; --ink: #22223b; --muted: #6b6a7a; --rule: #e3e2dc; --sindoor: #d0201a;
      color-scheme: light dark;
    }
    @media (prefers-color-scheme: dark) {
      :root { --paper: #16172a; --ink: #edebe4; --muted: #a3a1b3; --rule: #2f3048; --sindoor: #ff5a4e; }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--paper);
      color: var(--ink);
      font: 1rem/1.55 system-ui, "Noto Sans Devanagari", "Kohinoor Devanagari", "Nirmala UI", sans-serif;
    }
    main { max-width: 44rem; margin: 0 auto; padding: 2.5rem 1.25rem 3rem; }
    .site { margin: 0; font-size: 1.25rem; font-weight: 700; letter-spacing: 0; }
    .pitch { margin: 0.25rem 0 0; color: var(--muted); }
    .patro {
      display: block;
      margin-top: 3rem;
      padding-block: 1.75rem;
      border-block: 1px solid var(--rule);
      color: inherit;
      text-decoration: none;
    }
    .mark { font-family: "Patro Display", "Noto Serif Devanagari", serif; font-size: 4.5rem; line-height: 1; color: var(--sindoor); }
    .patro h1 { margin: 0.75rem 0 0; font-size: 1.563rem; line-height: 1.25; }
    .patro p { margin: 0.35rem 0 0; color: var(--muted); }
    .open { display: inline-block; margin-top: 1rem; padding: 0.55rem 1.4rem; border-radius: 999px; background: var(--ink); color: var(--paper); font-weight: 600; }
    .patro:hover .open, .patro:focus-visible .open { background: var(--sindoor); }
    .tool { display: grid; gap: 0.15rem; padding-block: 1.25rem; border-bottom: 1px solid var(--rule); color: inherit; text-decoration: none; }
    .tool strong { font-size: 1.15rem; color: #0f6b5c; text-decoration: underline; text-underline-offset: 0.2em; }
    @media (prefers-color-scheme: dark) { .tool strong { color: #5fd4bd; } }
    .tool .note { font-size: 0.875rem; color: var(--muted); }
    h2 { margin: 2.5rem 0 0.5rem; font-size: 1rem; color: var(--muted); font-weight: 400; }
    ul { margin: 0; padding: 0; list-style: none; }
    li {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0 1.5rem;
      padding-block: 0.8rem;
      border-top: 1px solid var(--rule);
    }
    li a { font-weight: 600; color: var(--ink); text-underline-offset: 0.2em; padding-block: 0.15rem; }
    li .note { grid-row: 2; font-size: 0.875rem; color: var(--muted); }
    li .en, li .note:last-child { grid-column: 2; }
    li .note:last-child { grid-row: 2; }
    footer { margin-top: 3rem; font-size: 0.875rem; color: var(--muted); }
    a:focus-visible { outline: 2px solid #2f5bd3; outline-offset: 3px; }
  </style>
</head>
<body>
  <main>
    <p class="site">400bc.com</p>
    <p class="pitch">Everyday tools for Nepal. Free, no ads, no sign-up.</p>

    <a class="patro" href="/calendar" lang="ne">
      <span class="mark" aria-hidden="true">पात्रो</span>
      <h1>नेपाली पात्रो <span lang="en">· Nepali Patro</span></h1>
      <p>आजको मिति, तिथि, चाडपर्व र सार्वजनिक बिदा</p>
      <p lang="en">Today's Nepali date, tithi, festivals and public holidays</p>
      <span class="open">पात्रो हेर्नुहोस्</span>
    </a>

    <a class="tool" href="/land" lang="ne">
      <strong>जग्गा नाप परिवर्तक <span lang="en">· Land area converter</span></strong>
      <span class="note">रोपनी–आना–पैसा–दाम, बिघा–कट्ठा–धुर, वर्ग फिट र मिटर</span>
      <span class="note" lang="en">Ropani, aana, bigha, kattha, square feet and metres</span>
    </a>

    <h2>पात्रोमा अरू <span lang="en">· Also in the calendar</span></h2>
    <ul role="list">${tools.map(row).join("")}
    </ul>

    <footer>
      <p><a href="/calendar/en" style="color: inherit">Nepali calendar in English</a></p>
    </footer>
  </main>
</body>
</html>
`;

mkdirSync(out, { recursive: true });
writeFileSync(`${out}index.html`, html);
writeFileSync(
  `${out}robots.txt`,
  ["User-agent: *", "Allow: /", "", "Sitemap: https://400bc.com/calendar/sitemap.xml", "Sitemap: https://400bc.com/land/sitemap.xml", ""].join("\n"),
);
