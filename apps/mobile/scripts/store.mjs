// Draws the Play Store images (store/) and the widget picker's preview
// (targets/android-widget/…/drawable*-nodpi) in headless Chrome. The app
// screens are the app's own code, exported for the web; the widget is drawn
// from data/ to the measures in PatroWidget.kt. From apps/mobile:
//   npm run data && npx expo export -p web --output-dir <dir>
//   CHROME=<headless chrome> node scripts/store.mjs <dir>
// The widget screenshot must be a real one before it is uploaded: save a
// phone's as store/captures/widget-<lang>.png and run this again. Until
// then it is written as 1-widget-DRAFT.png (.arch/0012).
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const MOBILE = new URL("..", import.meta.url).pathname;
const DATA = join(MOBILE, "../../data");
const STORE = join(MOBILE, "store");
const RES = join(MOBILE, "targets/android-widget/src/main/res");
const site = process.argv[2];
if (!process.env.CHROME || !site) throw new Error("usage: CHROME=<headless chrome> node scripts/store.mjs <web export dir>");

// One fixed day, so the images change only when the design does.
const NOW = "2027-02-01T06:15:00Z"; // Magh 18, 2083
const YEAR = 2083, MONTH = 10, DAY = 18;
const WEEKDAY = { ne: "सोमबार", en: "Monday" };
// PatroWidget.kt's adText for the day above, 2027-02-01.
const AD_DAY = { ne: "१ फेब्रुअरी", en: "1 February" };
const AD_FULL = { ne: "१ फेब्रुअरी २०२७", en: "1 February 2027" };

const range = JSON.parse(readFileSync(join(DATA, "range.json"), "utf8"));
const events = JSON.parse(readFileSync(join(DATA, `events/${YEAR}.json`), "utf8")).days;
const font = readFileSync(join(MOBILE, "assets/fonts/PatroDisplay.ttf")).toString("base64");
const digits = { ne: (n) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[d]), en: String };
const months = range.month_names;

/** The next public holiday after the day, in this month: enough for the fixed day above. */
function nextHoliday() {
  for (let d = DAY; d <= 32; d++) {
    const e = events[`${MONTH}-${d}`];
    if (e?.holiday && e.festival) return { name: e.festival, day: d, inDays: d - DAY };
  }
  throw new Error("no holiday left this month: pick another day");
}
const next = nextHoliday();

const LIGHT = { paper: "#fafaf8", ink: "#22223b", muted: "#6b6a7a", sindoor: "#d0201a" };
const DARK = { paper: "#121212", ink: "#e6e3dc", muted: "#a3a09a", sindoor: "#f0776b" };
// PatroWidget.kt's Colors: the widget itself, on see-through paper.
const GLASS_LIGHT = { paper: "#fafaf8a6", ink: "#22223b", muted: "#3c3b4f", sindoor: "#a81410" };
const GLASS_DARK = { paper: "#121212a6", ink: "#e6e3dc", muted: "#d4d1ca", sindoor: "#f59a90" };
const SANS = "font-family:Roboto,'Noto Sans','Noto Sans Devanagari',sans-serif";
const FACE = `@font-face{font-family:P;src:url(data:font/ttf;base64,${font})}*{box-sizing:border-box;margin:0;text-wrap:balance}`;

/** PatroWidget.kt's small and wide layouts, in dp. */
function widget(lang, c, width = 300, height = 160) {
  const n = digits[lang];
  const ne = lang === "ne";
  const line = "white-space:nowrap;line-height:1.3";
  const when = ne ? `${n(next.inDays)} दिनमा` : `In ${next.inDays} days`;
  return `<div style="width:${width}px;height:${height}px;border-radius:20px;background:${c.paper};color:${c.ink};padding:16px;display:flex;gap:16px;${SANS};font-size:13px">
    <div style="display:flex;flex-direction:column">
      <div style="${line};font-size:15px;font-weight:700">${months[lang][MONTH - 1]} ${n(YEAR)}</div>
      <div class="numeral" style="height:56px">${n(DAY)}</div>
      <div style="flex:1"></div>
      <div style="${line};color:${c.muted}">${WEEKDAY[lang]}</div>
      <div style="${line}">${events[`${MONTH}-${DAY}`].tithi}</div>
      <div style="${line};color:${c.muted}">${width < 250 ? AD_DAY[lang] : AD_FULL[lang]}</div>
    </div>
    ${width < 250 ? "" : `<div style="flex:1;display:flex;flex-direction:column">
      <div style="${line};color:${c.muted}">${ne ? "अर्को सार्वजनिक बिदा" : "Next public holiday"}</div>
      <div style="font-size:15px;font-weight:700;line-height:1.3;margin-top:4px;color:${c.sindoor}">${next.name}</div>
      <div style="flex:1"></div>
      <div style="${line};font-size:15px;font-weight:700">${when}</div>
      <div style="${line};color:${c.muted}">${months[lang][MONTH - 1]} ${n(next.day)}</div>
    </div>`}</div>`;
}

/** PatroWidget.kt's Strip, at its widest. */
function strip(lang, c, width = 350, height = 84) {
  const n = digits[lang];
  const line = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3";
  const pair = (top, colour, bottom, flex) => `<div style="${flex}"><div style="${line};font-size:15px;font-weight:700;color:${colour}">${top}</div><div style="${line};color:${c.muted}">${bottom}</div></div>`;
  return `<div style="width:${width}px;height:${height}px;border-radius:20px;background:${c.paper};color:${c.ink};padding:4px 16px;display:flex;align-items:center;gap:12px;${SANS};font-size:13px">
    <div class="numeral" data-height="40">${n(DAY)}</div>
    ${pair(`${months[lang][MONTH - 1]} <span style="font-weight:400;color:${c.muted}">&nbsp;${AD_DAY[lang]}</span>`, c.ink, `${WEEKDAY[lang]}, ${events[`${MONTH}-${DAY}`].tithi}`, "margin-right:8px")}
    ${pair(next.name, c.sindoor, lang === "ne" ? `${n(next.inDays)} दिनमा` : `In ${next.inDays} days`, "flex:1;min-width:0")}</div>`;
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".json": "application/json", ".ico": "image/x-icon" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const file = join(site, path === "/" ? "index.html" : path);
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
}).listen(4399, "127.0.0.1");

const chrome = spawn(process.env.CHROME, ["--remote-debugging-port=9362", "--no-sandbox", "about:blank"], { stdio: "ignore" });
process.on("exit", () => chrome.kill());
await new Promise((r) => setTimeout(r, 1500));
const target = (await (await fetch("http://127.0.0.1:9362/json")).json()).find((t) => t.type === "page");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const waiting = new Map();
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (waiting.has(d.id)) waiting.get(d.id)(d.result);
});
const send = (method, params = {}) => new Promise((r) => (waiting.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result.value;
const size = (width, height, deviceScaleFactor = 1) =>
  send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
const shot = async () => Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64");
await send("Page.enable");

/** Writes a PNG without an alpha channel, which Play wants for everything but the icon. */
function save(file, png) {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, png);
  execFileSync("convert", [file, "-alpha", "off", "-strip", `PNG24:${file}`]);
  console.log(file.slice(MOBILE.length));
}
/** As PatroWidget.kt's Numeral: the digits cropped to their ink, then scaled to the box's height. */
const CROP_NUMERALS = `for (const e of document.querySelectorAll(".numeral")) {
  const c = document.createElement("canvas").getContext("2d");
  c.font = "100px P";
  const m = c.measureText(e.textContent), l = m.actualBoundingBoxLeft, a = m.actualBoundingBoxAscent;
  const box = [-l, -a, l + m.actualBoundingBoxRight, a + m.actualBoundingBoxDescent];
  const h = e.dataset.height ?? 64;
  e.innerHTML = '<svg height="' + h + '" style="display:block" width="' + h * box[2] / box[3] + '" viewBox="' + box.join(" ") + '"><text font-family="P" font-size="100" fill="currentColor">' + e.textContent + "</text></svg>";
}`;
async function draw(width, height, scale, body) {
  await size(width, height, scale);
  const { frameTree } = await send("Page.getFrameTree");
  await send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: `<!doctype html><meta charset="utf-8"><style>${FACE}</style><body style="width:${width}px;height:${height}px;overflow:hidden">${body}` });
  await js("document.fonts.load('10px P','०0').then(()=>0)");
  await js(CROP_NUMERALS);
  await wait(300);
  return shot();
}

// The icon: 512, 32-bit. Play rounds it itself.
mkdirSync(STORE, { recursive: true });
execFileSync("convert", [join(MOBILE, "assets/icon.png"), "-resize", "512x512", "-strip", `PNG32:${join(STORE, "icon-512.png")}`]);

// The app's own screens.
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `{const D=Date,at=D.parse("${NOW}")-D.now();globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+at)}static now(){return D.now()+at}}}`,
});
const W = 360, H = 664, SCALE = 2.4;
async function app(lang, tab, scheme) {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
  await size(W, H, SCALE);
  await send("Page.navigate", { url: "http://127.0.0.1:4399/" });
  await wait(1500);
  const click = (selector, index) =>
    js(`(()=>{const e=document.querySelectorAll('${selector}')[${index}];e?.click();return !!e})()`);
  await js(`document.head.append(Object.assign(document.createElement("style"),{textContent:"*{scrollbar-width:none}"}))`);
  if (lang === "en" && !(await click("[role=button]", 1))) throw new Error("no language switch");
  await wait(200);
  if (tab && !(await click("[role=tab]", tab))) throw new Error(`no tab ${tab}`);
  await wait(500);
  return (await shot()).toString("base64");
}

// File name, tagline, tab.
const SLIDES = {
  ne: [["2-today", "हरेक दिनको तिथि र बिदा", 0], ["3-festivals", "आउँदा चाडपर्व र बाँकी दिन", 1], ["4-convert", "वि.सं. र ई.सं. साट्नुहोस्", 2], ["5-dark", "रातमा गाढा रूप", 0]],
  en: [["2-today", "Tithi and holidays for every day", 0], ["3-festivals", "Coming festivals and days left", 1], ["4-convert", "Convert between BS and AD", 2], ["5-dark", "Dark at night", 0]],
};
const slide = (title, inner, ground, ink) =>
  `<div style="height:1920px;background:${ground};color:${ink};${SANS}"><div style="height:327px;display:flex;align-items:center;justify-content:center;padding:0 90px;text-align:center;font-size:68px;font-weight:700;line-height:1.3">${title}</div>${inner}</div>`;

for (const lang of ["ne", "en"]) {
  const dir = join(STORE, lang);
  rmSync(join(dir, "1-widget.png"), { force: true });
  rmSync(join(dir, "1-widget-DRAFT.png"), { force: true });
  const real = join(STORE, `captures/widget-${lang}.png`);
  const title = lang === "ne" ? "आजको मिति, होम स्क्रिनमै" : "Today’s date on your home screen";
  const image = (b64) => `<img src="data:image/png;base64,${b64}" style="display:block;margin:0 auto;width:864px;height:1593px;object-fit:cover;object-position:top;border-radius:44px 44px 0 0">`;
  if (existsSync(real)) save(join(dir, "1-widget.png"), await draw(1080, 1920, 1, slide(title, image(readFileSync(real).toString("base64")), LIGHT.sindoor, LIGHT.paper)));
  else save(join(dir, "1-widget-DRAFT.png"), await draw(1080, 1920, 1, slide(title, `<div style="zoom:3;margin:130px 0 0 30px">${widget(lang, LIGHT)}<div style="height:24px"></div>${widget(lang, DARK)}</div>`, LIGHT.sindoor, LIGHT.paper)));
  for (const [name, text, tab] of SLIDES[lang]) {
    const dark = name === "5-dark";
    const png = await app(lang, tab, dark ? "dark" : "light");
    save(join(dir, `${name}.png`), await draw(1080, 1920, 1, slide(text, image(png), LIGHT.sindoor, LIGHT.paper)));
  }

  // The feature graphic: the days run across it, and today is the widget.
  const day = (d) => `<div style="font:150px/1 P;width:272px;text-align:center;opacity:.3;flex:none">${digits[lang](d)}</div>`;
  const row = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:${LIGHT.paper}">${day(DAY - 1)}<div style="width:480px;flex:none"></div>${day(DAY + 1)}</div>`;
  save(join(dir, "feature.png"), await draw(1024, 500, 1, `<div style="position:relative;height:500px;background:${LIGHT.sindoor}">${row}<div style="position:absolute;left:170px;top:76.25px;zoom:1.6">${widget(lang, LIGHT)}</div></div>`));
}

// The widget list's previews, for a light and a dark phone.
const PREVIEWS = [["patro_widget_preview", 160, 160, widget], ["patro_widget_strip_preview", 350, 84, strip], ["patro_widget_wide_preview", 300, 160, widget]];
for (const [folder, colours] of [["drawable-nodpi", GLASS_LIGHT], ["drawable-night-nodpi", GLASS_DARK]]) {
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  mkdirSync(join(RES, folder), { recursive: true });
  for (const [name, width, height, layout] of PREVIEWS) {
    writeFileSync(join(RES, folder, `${name}.png`), await draw(width, height, 2, layout("ne", colours, width, height)));
  }
  console.log(folder);
}
server.close();
process.exit(0);
