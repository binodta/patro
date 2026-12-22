/**
 * The home page and every tool page, in both languages. The calendar has its
 * own sitemap; robots.txt names both.
 */
import type { APIRoute } from "astro";
import { pairs } from "../lib/land/pairs.ts";
import { banks } from "../lib/license/banks.ts";
import { SITE, href } from "../lib/site.ts";
import { tools } from "../lib/tools.ts";

/** Each tool's pages besides its first. */
const extra: Record<string, string[]> = {
  land: pairs.map((p) => `/${p.slug}`),
  license: banks.map((bank) => `/${bank.id}`),
};

export const GET: APIRoute = () => {
  const urls = [
    `${SITE}/`,
    ...tools.flatMap((t) =>
      ["/", ...(extra[t.slug] ?? [])].flatMap((p) => [SITE + href(t.slug, "ne", p), SITE + href(t.slug, "en", p)]),
    ),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
