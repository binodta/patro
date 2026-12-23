import { defineConfig } from "vite";

// The widget's one page. Tauri serves dist/ from inside the program.
export default defineConfig({
  clearScreen: false,
  server: { port: 4323, strictPort: true },
  // WebKitGTK 2.40 and Safari 16: the oldest web views it runs in.
  // Fonts stay files: the page may load nothing but its own files (its CSP).
  build: { target: ["es2022", "safari16"], assetsInlineLimit: 0 },
});
