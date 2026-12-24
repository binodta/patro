/**
 * The pages to rank, in both languages. Built from the same lists as the
 * pages themselves (lib/paths.ts), so the two cannot disagree. Left out: the
 * 404 page, the browser-rendered old days, day pages outside this year and
 * next (noindex, lib/data.ts), and years and months before SITEMAP_FROM,
 * which stay indexable but are not pushed.
 *
 * lastmod (.arch/0006): the home page shows today, so it changes every Nepal
 * day. Every other page is dated by the newest commit to what renders it:
 * the site's code, and the data its year or list is built from.
 */
import type { APIRoute } from "astro";
import { nepalDay } from "@patro/core";
import { indexedDay, SITEMAP_FROM } from "../lib/data";
import { pagePath } from "../lib/i18n";
import { lastChanged, latest, urlEntry } from "../lib/lastmod";
import { dayPaths, festivalPaths, holidayPaths, monthPaths, yearPaths } from "../lib/paths";

export const GET: APIRoute = ({ site }) => {
  const code = lastChanged("apps/web/src/", "packages/core/src/");
  const withCode = (...data: string[]) => latest(code, lastChanged(...data));
  // A year's pages read its events and its official holiday list.
  const yearDate = new Map<string, string | undefined>();
  const ofYear = (year: string) => {
    if (!yearDate.has(year)) {
      yearDate.set(year, withCode(`data/events/${year}.json`, `festivals/holidays/${year}.json`, "data/range.json"));
    }
    return yearDate.get(year);
  };
  const festivals = withCode("data/festivals.json");
  const range = withCode("data/range.json");

  const pages: [string, string | undefined][] = [
    ["/", nepalDay(Date.now())],
    ["/converter", range],
    ["/age", range],
    ["/festivals", festivals],
    ...festivalPaths().map(({ params }): [string, string | undefined] => [`/festivals/${params.slug}`, festivals]),
    ["/subscribe", withCode("data/ics/")],
    ...yearPaths().filter(({ props }) => props.year >= SITEMAP_FROM).map(({ params }): [string, string | undefined] => [`/${params.year}`, ofYear(params.year)]),
    ...holidayPaths().map(({ params }): [string, string | undefined] => [`/${params.year}/holidays`, ofYear(params.year)]),
    ...monthPaths().filter(({ props }) => props.year >= SITEMAP_FROM).map(({ params }): [string, string | undefined] => [`/${params.year}/${params.month}`, ofYear(params.year)]),
    ...dayPaths().filter(({ props }) => indexedDay(props.year)).map(({ params }): [string, string | undefined] => [`/${params.year}/${params.month}/${params.day}`, ofYear(params.year)]),
  ];
  const origin = String(site).replace(/\/$/, "");
  const urls = pages.flatMap(([p, date]) => [urlEntry(origin + pagePath("ne", p), date), urlEntry(origin + pagePath("en", p), date)]);
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join("\n") +
    "\n</urlset>\n";
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
