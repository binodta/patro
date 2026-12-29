/**
 * The printed-patro palette, the same tokens as the web
 * (design/references.md, apps/web/src/styles/global.css): ink on paper,
 * sindoor only for red days. The dark one is a near-neutral dark gray with
 * off-white text and a softer red, every text colour at least 4.5:1. It is
 * light or dark as the reader chose in the masthead, or as the phone is until
 * they choose.
 */
import { useSyncExternalStore } from "react";
import { useColorScheme } from "react-native";
import { reloadWidget, setNightMode } from "../modules/patro-widget";
import { savedTheme, saveTheme, type Theme } from "./storage";

const palettes = {
  light: { paper: "#fafaf8", ink: "#22223b", muted: "#6b6a7a", rule: "#e3e2dc", sindoor: "#d0201a", focus: "#2f5bd3" },
  dark: { paper: "#121212", ink: "#e6e3dc", muted: "#a3a09a", rule: "#33322f", sindoor: "#f0776b", focus: "#94b3f5" },
};

export type Palette = typeof palettes.light;

let chosen = savedTheme();
// Android 12+ draws the launch screen before any of the app runs; telling it
// the choice now means the next launch opens in it too (modules/patro-widget).
setNightMode(chosen);
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/**
 * The theme on screen, and its switch. As on the web (design/theme.ts), a
 * choice is kept until the reader switches again, whatever the phone does
 * later; until the first choice, the app follows the phone.
 */
export function useTheme(): { theme: Theme; switchTheme: () => void } {
  const phone: Theme = useColorScheme() === "dark" ? "dark" : "light";
  const theme = useSyncExternalStore(subscribe, () => chosen, () => chosen) ?? phone;
  const switchTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    chosen = next;
    saveTheme(next);
    setNightMode(next);
    reloadWidget();
    for (const listener of listeners) listener();
  };
  return { theme, switchTheme };
}

export function usePalette(): Palette {
  return palettes[useTheme().theme];
}

/** Eczar ExtraBold, subset to numerals and पात्रो (tools/fonts/subset.sh). */
export const DISPLAY = "PatroDisplay";
