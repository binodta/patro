/**
 * What the page asks of its window. In a plain browser (npm run
 * desktop:preview) every call does nothing.
 */
import { invoke, isTauri } from "@tauri-apps/api/core";
import { LogicalSize, PhysicalPosition } from "@tauri-apps/api/dpi";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow, primaryMonitor } from "@tauri-apps/api/window";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { Settings } from "./settings";

const inApp = isTauri();
/** An icon in the system's bar: Linux only (src-tauri/src/bar.rs). */
export const hasBar = inApp && navigator.userAgent.includes("Linux");
export const WIDTH = 320;

/** Makes the window exactly as high as the card. On Linux it never gets lower
 * than tauri.conf.json's height, so that is less than any card. */
export async function fit(height: number) {
  if (inApp) await getCurrentWindow().setSize(new LogicalSize(WIDTH, Math.ceil(height)));
}

/** Over the other windows ("top"), or under them. */
export async function level(where: "top" | "desktop") {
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
export async function focus() {
  if (inApp) await getCurrentWindow().setFocus();
}
export async function hide() {
  if (inApp) await getCurrentWindow().hide();
}
export function onBlur(run: () => void) {
  if (inApp) getCurrentWindow().onFocusChanged(({ payload: focused }) => focused || run());
}

/** Next to the system's bar, at the end where its icons are. */
export async function besideBar(height: number) {
  const screen = inApp && (await primaryMonitor());
  if (!screen) return;
  const px = (n: number) => Math.round(n * screen.scaleFactor);
  const { position, size, workArea } = screen;
  const bottom = position.y + size.height;
  const workBottom = workArea.position.y + workArea.size.height;
  const x = workArea.position.x + workArea.size.width - px(WIDTH + 8);
  // Some desktops do not say where their bar is: then leave room at the top.
  const y =
    workArea.position.y > position.y
      ? workArea.position.y + px(8)
      : workBottom < bottom
        ? workBottom - px(height + 8)
        : position.y + px(44);
  await getCurrentWindow().setPosition(new PhysicalPosition(x, y));
}

/** The icon, its hint and its menu. */
export interface Bar {
  icon: number[];
  title: string;
  show: string;
  open: string;
  quit: string;
}
export async function setBar(bar: Bar) {
  if (hasBar) await invoke("set_bar", { bar });
}
/** Whether the desktop shows such icons at all: GNOME needs an extension. */
export const barShown = async () => hasBar && (await invoke<boolean>("bar_shown"));
/** "click" and the menu's choices; "show" when the program is opened again. */
export function onBar(run: (what: "click" | "show" | "open" | "quit") => void) {
  if (inApp) listen<"click" | "show" | "open" | "quit">("bar", (event) => run(event.payload));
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
