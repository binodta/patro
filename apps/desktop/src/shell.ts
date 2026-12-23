/**
 * What the page asks of its window. In a plain browser (npm run
 * desktop:preview) every call does nothing.
 */
import { isTauri } from "@tauri-apps/api/core";
import { LogicalSize } from "@tauri-apps/api/dpi";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { Settings } from "./settings";

const inApp = isTauri();
export const WIDTH = 320;

/** Makes the window exactly as high as the card. On Linux it never gets lower
 * than tauri.conf.json's height, so that is less than any card. */
export async function fit(height: number) {
  if (inApp) await getCurrentWindow().setSize(new LogicalSize(WIDTH, Math.ceil(height)));
}

export async function place(where: Settings["place"]) {
  if (!inApp) return;
  const win = getCurrentWindow();
  // One off before the other on: a window cannot be both.
  if (where === "top") {
    await win.setAlwaysOnBottom(false);
    await win.setAlwaysOnTop(true);
  } else {
    await win.setAlwaysOnTop(false);
    await win.setAlwaysOnBottom(true);
  }
}

export async function show() {
  if (inApp) await getCurrentWindow().show();
}
export async function drag() {
  if (inApp) await getCurrentWindow().startDragging();
}
export async function quit() {
  if (inApp) await getCurrentWindow().close();
}
export async function open(url: string) {
  if (inApp) await openUrl(url);
  else window.open(url);
}

export const startsWithComputer = async () => inApp && (await isEnabled());
export async function startWithComputer(on: boolean) {
  if (inApp) await (on ? enable() : disable());
}
