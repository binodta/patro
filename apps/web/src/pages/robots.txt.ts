import type { APIRoute } from "astro";
import { BASE } from "../lib/i18n";

// Crawlers read only 400bc.com/robots.txt; deploy/nginx.conf serves this file
// there while the calendar is the only thing on 400bc.com.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(`${BASE}/sitemap.xml`, site)}\n`, {
    headers: { "Content-Type": "text/plain" },
  });
