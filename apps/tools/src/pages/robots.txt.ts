/**
 * 400bc.com's robots.txt: everything allowed, every sitemap named. The index
 * lists the other two; they stay named here too, as Search Console has them.
 */
import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    ["User-agent: *", "Allow: /", "", "Sitemap: https://400bc.com/sitemap-index.xml", "Sitemap: https://400bc.com/calendar/sitemap.xml", "Sitemap: https://400bc.com/sitemap.xml", ""].join("\n"),
    { headers: { "Content-Type": "text/plain" } },
  );
