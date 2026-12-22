/** Every land page, in both languages. Listed in the root robots.txt. */
import type { APIRoute } from "astro";
import { SITE, pagePath } from "../lib/i18n.ts";
import { pairs } from "../lib/pairs.ts";

export const GET: APIRoute = () => {
  const paths = ["/", ...pairs.map((p) => `/${p.slug}`)];
  const urls = paths.flatMap((p) => [SITE + pagePath("ne", p), SITE + pagePath("en", p)]);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
