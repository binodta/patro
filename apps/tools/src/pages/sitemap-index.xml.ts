/**
 * The one sitemap address to give a search engine: it lists the tools'
 * sitemap and the calendar's (.arch/0006). The calendar's home page shows
 * today, so its sitemap changes every Nepal day; the tools' changes with the
 * newest commit to apps/tools.
 */
import type { APIRoute } from "astro";
import { nepalDay } from "@patro/core";
import { lastChanged, urlEntry } from "../lib/lastmod.ts";
import { SITE } from "../lib/site.ts";

export const GET: APIRoute = () => {
  const sitemaps: [string, string | undefined][] = [
    [`${SITE}/sitemap.xml`, lastChanged("apps/tools/")],
    [`${SITE}/calendar/sitemap.xml`, nepalDay(Date.now())],
  ];
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    sitemaps.map(([loc, date]) => urlEntry(loc, date).replace(/url>/g, "sitemap>")).join("\n") +
    "\n</sitemapindex>\n";
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
