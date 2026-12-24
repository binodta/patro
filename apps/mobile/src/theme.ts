/**
 * The printed-patro palette, the same tokens as the web
 * (design/references.md, apps/web/src/styles/global.css): ink on paper,
 * sindoor only for red days. The dark one is a near-neutral dark gray with
 * off-white text and a softer red, every text colour at least 4.5:1. It is
 * light or dark as the phone is, or as the reader chose in the masthead.
 */
import { useSyncExternalStore } from "react";
import { useColorScheme } from "react-native";
import { reloadWidget } from "../modules/patro-widget";
import { savedTheme, saveTheme, type Theme } from "./storage";

const palettes = {
  light: { paper: "#fafaf8", ink: "#22223b", muted: "#6b6a7a", rule: "#e3e2dc", sindoor: "#d0201a", focus: "#2f5bd3" },
  dark: { paper: "#121212", ink: "#e6e3dc", muted: "#a3a09a", rule: "#33322f", sindoor: "#f0776b", focus: "#94b3f5" },
};

export type Palette = typeof palettes.light;

let chosen = savedTheme();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/**
 * The theme on screen, and its switch. As on the web, choosing what the phone
 * already shows forgets the choice, so the app follows the phone again.
 */
export function useTheme(): { theme: Theme; switchTheme: () => void } {
  const phone: Theme = useColorScheme() === "dark" ? "dark" : "light";
  const theme = useSyncExternalStore(subscribe, () => chosen, () => chosen) ?? phone;
  const switchTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    chosen = next === phone ? null : next;
    saveTheme(chosen);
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
