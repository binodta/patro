/**
 * /alerts' lists as HTML, the same at build time and in the browser, so a
 * page drawn from a day-old build and one refreshed from /api/* read alike.
 * Every string from BIPAD is escaped here.
 */
import type { Locale } from "../site.ts";
import { digits } from "../format.ts";
import { details, type Alert, type Incident, type Kind, type Sorted } from "./alerts.ts";

export const WORDS = {
  ne: {
    kinds: { river: "बाढी", rain: "भारी वर्षा", road: "सडक", fire: "आगो", pollution: "वायु प्रदूषण", other: "अन्य" } as Record<Kind, string>,
    warn: (n: number) => `अहिले ${digits(String(n), "ne")} वटा चेतावनी लागू छ।`,
    calm: "अहिले बाढी, वर्षा, सडक वा आगोको कुनै चेतावनी लागू छैन।",
    old: "पछिल्लो पटक पढ्दा बाढी, वर्षा, सडक वा आगोको कुनै चेतावनी लागू थिएन।",
    none: "विपद् पोर्टलमा अहिले पुग्न सकिएन।",
    from: "सुरु",
    until: "सम्म",
    noEnd: "अन्त्य समय नदिइएको",
    ended: "सकियो",
    air: (n: number) => `वायु प्रदूषण, पछिल्लो २४ घण्टा (${digits(String(n), "ne")} ठाउँ)`,
    earlier: (n: number) => `पछिल्लो एक हप्तामा सकिएका चेतावनी (${digits(String(n), "ne")})`,
    noIncidents: "विपद् पोर्टलले हालै कुनै घटना देखाएको छैन।",
    reports: (n: number) => `(${digits(String(n), "ne")} वटा विवरण)`,
    read: "विपद् पोर्टलबाट पढिएको",
  },
  en: {
    kinds: { river: "Flood", rain: "Heavy rain", road: "Road", fire: "Fire", pollution: "Air pollution", other: "Other" } as Record<Kind, string>,
    warn: (n: number) => (n === 1 ? "1 warning in force now." : `${n} warnings in force now.`),
    calm: "No flood, rain, road or fire warning is in force now.",
    old: "No flood, rain, road or fire warning was in force when last read.",
    none: "Could not reach the disaster portal just now.",
    from: "from",
    until: "until",
    noEnd: "no end time given",
    ended: "ended",
    air: (n: number) => `Air pollution, last 24 hours (${n} ${n === 1 ? "place" : "places"})`,
    earlier: (n: number) => `Warnings that ended in the last week (${n})`,
    noIncidents: "The disaster portal lists no recent incidents.",
    reports: (n: number) => `(${n} reports)`,
    read: "Read from the disaster portal",
  },
};

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const OFFSET = (5 * 60 + 45) * 60_000;

/**
 * How the page writes a day and its language. `day` is given by the caller
 * (`days.ts`, over @patro/core's lookup), so this file needs no calendar.
 */
export interface Fmt {
  lang: Locale;
  /** A Nepal day, "2026-12-24", for reading: "पुष ९". */
  day: (iso: string) => string;
}

/** An instant in Nepal time: "पुष ९, २०:०९". */
export function when(ms: number, f: Fmt): string {
  const local = new Date(ms + OFFSET).toISOString();
  return `${f.day(local.slice(0, 10))}, ${digits(local.slice(11, 16), f.lang)}`;
}

function item(a: Alert, f: Fmt, now: number): string {
  const { lang } = f;
  const w = WORDS[lang];
  const title = lang === "ne" && a.titleNe ? a.titleNe : a.title;
  const end = a.expires === null ? w.noEnd : a.expires <= now ? `${w.ended} ${when(a.expires, f)}` : lang === "en" ? `${w.until} ${when(a.expires, f)}` : `${when(a.expires, f)} ${w.until}`;
  const start = lang === "en" ? `${w.from} ${when(a.started, f)}` : `${when(a.started, f)} ${w.from}`;
  const facts = details(a.description)
    .map(([label, value]) => esc(label ? `${label}: ${value}` : value))
    .join(" · ");
  return (
    `<li class="alert ${a.kind}"><span class="kind">${esc(w.kinds[a.kind])}</span> <strong>${esc(title)}</strong>` +
    `<span class="meta">${esc(start)} · ${esc(end)}</span>` +
    (facts ? `<span class="facts" lang="en">${facts}</span>` : "") +
    `</li>`
  );
}

const list = (items: Alert[], f: Fmt, now: number) => `<ul class="alerts">${items.map((a) => item(a, f, now)).join("")}</ul>`;

/**
 * The warnings: a line saying whether any is in force, then the lists. Null:
 * BIPAD did not answer. `stale`: an older copy (the build's, or one nginx
 * keeps while BIPAD is down), so no warning in it is not an all-clear.
 */
export function renderAlerts(sorted: Sorted | null, f: Fmt, now: number, stale = false): string {
  const w = WORDS[f.lang];
  if (!sorted) return `<p class="band none">${esc(w.none)}</p>`;
  const quiet = stale ? `<p class="band none">${esc(w.old)}</p>` : `<p class="band calm">${esc(w.calm)}</p>`;
  let html = sorted.now.length ? `<p class="band warn">${esc(w.warn(sorted.now.length))}</p>${list(sorted.now, f, now)}` : quiet;
  if (sorted.air.length) html += `<details><summary>${esc(w.air(sorted.air.length))}</summary>${list(sorted.air, f, now)}</details>`;
  if (sorted.ended.length) html += `<details><summary>${esc(w.earlier(sorted.ended.length))}</summary>${list(sorted.ended, f, now)}</details>`;
  return html;
}

/** The disaster record, by the day each incident happened, newest first. */
export function renderIncidents(incidents: Incident[] | null, f: Fmt): string {
  const w = WORDS[f.lang];
  if (!incidents) return `<p class="band none">${esc(w.none)}</p>`;
  if (!incidents.length) return `<p class="note">${esc(w.noIncidents)}</p>`;
  const byDay = new Map<string, Incident[]>();
  for (const i of [...incidents].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))) {
    if (!byDay.has(i.day)) byDay.set(i.day, []);
    byDay.get(i.day)!.push(i);
  }
  let html = "";
  for (const [d, items] of byDay) {
    html += `<h3>${esc(f.day(d))}</h3><ul class="incidents">`;
    // BIPAD may hold several reports of one place on one day: listed once, counted.
    const counts = new Map<string, number>();
    for (const i of items) {
      const title = f.lang === "ne" && i.titleNe ? i.titleNe : i.title;
      counts.set(title, (counts.get(title) ?? 0) + 1);
    }
    html += [...counts].map(([title, n]) => `<li>${esc(title)}${n > 1 ? ` <span class="count">${esc(w.reports(n))}</span>` : ""}</li>`).join("");
    html += `</ul>`;
  }
  return html;
}

/** "Read from the disaster portal: पुष ९, २०:०९". */
export const readAt = (ms: number, f: Fmt) => `${WORDS[f.lang].read}: ${when(ms, f)}`;
