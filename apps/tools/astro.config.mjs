import { defineConfig } from "astro/config";

// Static output only, like the calendar: every page is pre-rendered HTML.
// This app owns the site's root: the home page and every tool at /<tool>
// (.arch/0008); the calendar is apps/web, at /calendar.
export default defineConfig({
  site: "https://400bc.com",
  output: "static",
  trailingSlash: "never",
  build: { format: "directory" },
  compressHTML: true,
});
