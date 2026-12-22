/**
 * The printed-patro palette, the same tokens as the web
 * (design/references.md): ink on paper, sindoor only for red days.
 */
import { useColorScheme } from "react-native";

const palettes = {
  light: { paper: "#fafaf8", ink: "#22223b", muted: "#6b6a7a", rule: "#e3e2dc", sindoor: "#d0201a", focus: "#2f5bd3" },
  dark: { paper: "#16172a", ink: "#edebe4", muted: "#a3a1b3", rule: "#2c2d45", sindoor: "#ff5a4e", focus: "#8fb0ff" },
};

export type Palette = typeof palettes.light;

export function usePalette(): Palette {
  return useColorScheme() === "dark" ? palettes.dark : palettes.light;
}

/** Eczar ExtraBold, subset to numerals and पात्रो (tools/fonts/subset.sh). */
export const DISPLAY = "PatroDisplay";
