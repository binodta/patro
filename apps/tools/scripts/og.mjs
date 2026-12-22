// Draws each tool's share image (public/<slug>/og-<lang>.png, 1200 × 630)
// in headless Chrome, from the tool list, in the land image's style. Run
// after adding a tool, and commit the images:
//   CHROME=/path/to/chrome-headless-shell node scripts/og.mjs
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tools } from "../src/lib/tools.ts";

const chromePath = process.env.CHROME;
if (!chromePath) throw new Error("set CHROME to a headless Chrome");
const port = 9361;
const chrome = spawn(chromePath, [`--remote-debugging-port=${port}`, "--no-sandbox", "about:blank"], { stdio: "ignore" });
process.on("exit", () => chrome.kill());
await new Promise((r) => setTimeout(r, 1500));
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const waiting = new Map();
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (waiting.has(d.id)) waiting.get(d.id)(d.result);
});
const send = (method, params = {}) => new Promise((r) => (waiting.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const tool of tools) {
  if (tool.slug === "land") continue; // its own, with a worked example
  for (const lang of ["ne", "en"]) {
    const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1200px;height:630px;background:#0f6b5c;color:#f5f1e6;font-family:'Noto Sans Devanagari','Noto Sans',sans-serif;box-sizing:border-box;padding:88px 88px 56px;display:flex;flex-direction:column">
      <div style="font-size:88px;font-weight:700;line-height:1.15">${esc(tool[lang])}</div>
      <div style="font-size:40px;margin-top:36px;opacity:.85">${esc(lang === "en" ? tool.enNote : tool.neNote)}</div>
      <div style="margin-top:auto;font-size:32px;opacity:.85">400bc.com/${tool.slug}</div></body>`;
    await send("Page.navigate", { url: "data:text/html;charset=utf-8," + encodeURIComponent(html) });
    await new Promise((r) => setTimeout(r, 400));
    const shot = await send("Page.captureScreenshot", { format: "png" });
    const dir = new URL(`../public/${tool.slug}/`, import.meta.url);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(new URL(`og-${lang}.png`, dir), Buffer.from(shot.data, "base64"));
    console.log(`public/${tool.slug}/og-${lang}.png`);
  }
}
process.exit(0);
