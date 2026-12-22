import { defineConfig } from "astro/config";

// Static output only: every page is pre-rendered HTML (.arch/0001 D3, D6).
export default defineConfig({
  site: "https://patro.400bc.com",
  output: "static",
  trailingSlash: "never",
  build: { format: "directory" },
  // Astro inlines small stylesheets and scripts, so a page is one request
  // plus fonts.
  compressHTML: true,
});
