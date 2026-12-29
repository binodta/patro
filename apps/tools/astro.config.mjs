import { defineConfig } from "astro/config";

// Static output only, like the calendar: every page is pre-rendered HTML.
// This app owns the site's root: the home page and every tool at /<tool>
// (.arch/0008); the calendar is apps/web, at /calendar.
export default defineConfig({
  site: "https://400bc.com",
  output: "static",
  trailingSlash: "never",
  // Every page's CSS is inlined, whatever its size: a page is one request
  // before it can paint, with no stylesheet to wait for (design/system.md).
  // Each page's CSS is a few KB gzipped, less than one round trip costs on a
  // phone in Nepal.
  build: { format: "directory", inlineStylesheets: "always" },
  compressHTML: true,
});
