import { defineConfig } from "astro/config";

// Static output only: every page is pre-rendered HTML (.arch/0001 D3, D6).
export default defineConfig({
  site: "https://400bc.com",
  // The calendar lives at 400bc.com/calendar (.arch/0005); src/lib/i18n.ts
  // BASE must match.
  base: "/calendar",
  output: "static",
  trailingSlash: "never",
  build: { format: "directory" },
  // Astro inlines small stylesheets and scripts, so a page is one request
  // plus fonts.
  compressHTML: true,
});
