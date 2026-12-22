/**
 * Every indexable page, in both languages. Built from the same lists as the
 * pages themselves (lib/paths.ts), so the two cannot disagree. The 404 page
 * and the browser-rendered old days are left out.
 */
import type { APIRoute } from "astro";
import { pagePath } from "../lib/i18n";
import { dayPaths, festivalPaths, holidayPaths, monthPaths, yearPaths } from "../lib/paths";

export const GET: APIRoute = ({ site }) => {
  const paths = [
    "/",
    "/converter",
    "/age",
    "/festivals",
    ...festivalPaths().map(({ params }) => `/festivals/${params.slug}`),
    "/subscribe",
    ...yearPaths().map(({ params }) => `/${params.year}`),
    ...holidayPaths().map(({ params }) => `/${params.year}/holidays`),
    ...monthPaths().map(({ params }) => `/${params.year}/${params.month}`),
    ...dayPaths().map(({ params }) => `/${params.year}/${params.month}/${params.day}`),
  ];
  const origin = String(site).replace(/\/$/, "");
  const urls = paths.flatMap((p) => [origin + pagePath("ne", p), origin + pagePath("en", p)]);
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `<url><loc>${u}</loc></url>`).join("\n") +
    "\n</urlset>\n";
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
