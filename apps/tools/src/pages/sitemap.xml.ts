/**
 * The home page and every tool page, in both languages. The calendar has its
 * own sitemap; /sitemap-index.xml lists both, and robots.txt names all three.
 *
 * lastmod (.arch/0006): the newest commit to the files a page is built from
 * (its pages, view, library, content and public files, and the frame every
 * tool shares), so a date moves only when the page itself can have changed.
 */
import type { APIRoute } from "astro";
import { pairs } from "../lib/land/pairs.ts";
import { banks } from "../lib/license/banks.ts";
import { pathOf } from "../lib/loksewa/banks.ts";
import { current, exams, topics } from "../lib/loksewa/content.ts";
import { lastChanged, latest, urlEntry } from "../lib/lastmod.ts";
import { SITE, href } from "../lib/site.ts";
import { tools } from "../lib/tools.ts";

/** Each tool's pages besides its first. */
const extra: Record<string, string[]> = {
  land: pairs.map((p) => `/${p.slug}`),
  license: banks.map((bank) => `/${bank.id}`),
  loksewa: [...exams.map((e) => `/${e.slug}`), ...topics.map((t) => `/topic/${t.id}`)],
};

/** A tool's view folder, where its name differs from the slug. */
const views: Record<string, string> = { "nepali-numbers": "numbers", "nepali-date-words": "datewords", "unicode-to-preeti": "preeti" };

/** Generated data a tool's pages are built from, by path from the repo root. */
const data: Record<string, string[]> = { saait: ["data/saait.json"] };

const app = "apps/tools/";
/** The frame around every page: layouts, shared components and site.ts. */
const frame = () => lastChanged(`${app}src/layouts/`, `${app}src/components/`, `${app}src/lib/site.ts`);
/** The files one tool's pages are built from. */
const toolFiles = (slug: string) => {
  const view = views[slug] ?? slug.replace(/-/g, "");
  return [`${app}src/pages/${slug}/`, `${app}src/views/${view}/`, `${app}src/lib/${slug}/`, `${app}public/${slug}/`, `${app}content/${slug}/`, ...(data[slug] ?? [])];
};

/** Every page of the sitemap, with its lastmod when git knows it. */
function entries(): [string, string | undefined][] {
  const shared = frame();
  const home = latest(shared, lastChanged(`${app}src/views/home/`, `${app}src/lib/tools.ts`, `${app}src/pages/index.astro`, `${app}src/pages/en/`));
  const privacy = latest(shared, lastChanged(...toolFiles("privacy")));
  const about = latest(shared, lastChanged(...toolFiles("about")));
  // The widgets page shows the embeds, so their files count too.
  const widgets = latest(shared, lastChanged(...toolFiles("widgets"), `${app}src/views/embed/`));
  const ofTool = (slug: string) => latest(shared, lastChanged(...toolFiles(slug)));
  const loksewa = ofTool("loksewa");
  return [
    [`${SITE}/`, home],
    [`${SITE}/en`, home],
    [`${SITE}/about`, about],
    [`${SITE}/about/en`, about],
    [`${SITE}/privacy`, privacy],
    [`${SITE}/privacy/en`, privacy],
    [`${SITE}/widgets`, widgets],
    [`${SITE}/widgets/en`, widgets],
    ...tools.flatMap((t) => {
      const date = ofTool(t.slug);
      return ["/", ...(extra[t.slug] ?? [])].flatMap((p): [string, string | undefined][] => [
        [SITE + href(t.slug, "ne", p), date],
        [SITE + href(t.slug, "en", p), date],
      ]);
    }),
    // A Loksewa question has a page only in the languages it is written in.
    ...current.flatMap((q) =>
      (q.lang === "both" ? (["ne", "en"] as const) : [q.lang]).map((lang): [string, string | undefined] => [
        SITE + href("loksewa", lang, pathOf(q)),
        loksewa,
      ]),
    ),
  ];
}

export const GET: APIRoute = () => {
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries()
    .map(([loc, date]) => urlEntry(loc, date))
    .join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
