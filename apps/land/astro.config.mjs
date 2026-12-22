import { defineConfig } from "astro/config";

// Static output only, like the calendar: every page is pre-rendered HTML.
export default defineConfig({
  site: "https://400bc.com",
  // Served at 400bc.com/land (.arch/0008); src/lib/i18n.ts BASE must match.
  base: "/land",
  output: "static",
  trailingSlash: "never",
  build: { format: "directory" },
  compressHTML: true,
});
