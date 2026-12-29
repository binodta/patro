import { defineConfig } from "astro/config";

// Static output only: every page is pre-rendered HTML (.arch/0001 D3, D6).
export default defineConfig({
  site: "https://400bc.com",
  // The calendar lives at 400bc.com/calendar (.arch/0005); src/lib/i18n.ts
  // BASE must match.
  base: "/calendar",
  output: "static",
  trailingSlash: "never",
  // Every page's CSS is inlined, whatever its size: a page is one request
  // before it can paint, with no stylesheet to wait for (design/system.md).
  // Each page's CSS is a few KB gzipped, less than one round trip costs on a
  // phone in Nepal.
  build: { format: "directory", inlineStylesheets: "always" },
  compressHTML: true,
});
