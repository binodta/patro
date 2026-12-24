/**
 * The 404 page's script (views/NotFoundView.astro). A day path outside the
 * pre-rendered window is rendered here from range.json: both dates and the
 * weekday. There is no festival data for those years, so no tithi. An unpadded
 * month or day path is sent to its canonical URL. Anything else stays
 * "not found".
 */
import {
  bsPath,
  formatADDate,
  formatBSDate,
  monthInfo,
  numeral,
  toAD,
  weekdayName,
  weekdayOf,
  type Locale,
  type RangeFile,
} from "@patro/core";
import { BASE, dictionary } from "../lib/i18n";

const match = /^\/calendar(\/en)?\/(\d{4})\/(\d{1,2})(?:\/(\d{1,2}))?\/?$/.exec(location.pathname);
if (match) {
  // The mascot is for pages that do not exist, not for a day rendered here.
  const yeti = document.querySelector<HTMLElement>("[data-yeti]")!;
  yeti.hidden = true;
  void render(match).finally(() => {
    yeti.hidden = !document.querySelector<HTMLElement>('[data-field="details"]')!.hidden;
  });
}

async function render([, en, y, m, d]: RegExpExecArray): Promise<void> {
  const root = document.querySelector<HTMLElement>("[data-fallback]");
  if (!root) return;
  const range = (await fetch(`${BASE}/data/range.json`).then((r) => r.json())) as RangeFile;
  const year = Number(y);
  const month = Number(m);
  const info = monthInfo(range, year, month);
  if (!info) return;
  const pagePrefix = en ? `${BASE}/en` : BASE;
  const monthPath = `${pagePrefix}/${year}/${String(month).padStart(2, "0")}`;
  if (d === undefined) {
    // Every month is pre-rendered, so only an unpadded month lands here.
    if (m.length === 1) location.replace(monthPath);
    return;
  }
  const day = Number(d);
  if (day < 1 || day > info.days) return;
  const bs = { year, month, day };
  const from = Number(root.dataset.dayFrom);
  const to = Number(root.dataset.dayTo);
  if (year >= from && year <= to) {
    // A pre-rendered day reached by an unpadded link.
    if (m.length === 1 || d.length === 1) location.replace(pagePrefix + bsPath(bs));
    return;
  }

  const lang: Locale = en ? "en" : "ne";
  const t = dictionary[lang];
  const ad = toAD(range, bs) as string;
  const bsText = formatBSDate(range, bs, lang);
  const field = (name: string) => root.querySelector(`[data-field="${name}"]`) as HTMLElement;

  document.documentElement.lang = lang;
  document.title = `${bsText} (${formatADDate(ad, lang)}) | ${t.siteName}`;
  field("title").textContent = bsText;
  field("body").textContent = weekdayName(weekdayOf(ad), lang);
  field("ad").textContent = formatADDate(ad, lang);
  field("details").hidden = false;
  const link = field("link") as HTMLAnchorElement;
  link.href = monthPath;
  link.textContent = `${t.seeMonth}: ${(lang === "en" ? info.nameEn : info.nameNe)} ${numeral(year, lang)}`;
}
