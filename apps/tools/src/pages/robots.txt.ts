/** 400bc.com's robots.txt: everything allowed, every sitemap named. */
import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    ["User-agent: *", "Allow: /", "", "Sitemap: https://400bc.com/calendar/sitemap.xml", "Sitemap: https://400bc.com/sitemap.xml", ""].join("\n"),
    { headers: { "Content-Type": "text/plain" } },
  );
