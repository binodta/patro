/**
 * Today's prices from their publishers, read the same way at build time
 * (for the page's first view) and in the browser (from this site's own
 * cached proxies, /api/*, .arch/0008). Each parser takes the publisher's
 * JSON as it comes and throws on a shape it does not know, so a changed API
 * shows the last good prices instead of wrong ones.
 */

/** The Nepal date (+05:45) of an instant: "2026-12-22". */
export const nepalDate = (iso: string) => new Date(Date.parse(iso) + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);

const num = (v: unknown) => {
  const n = typeof v === "number" || (typeof v === "string" && v.trim()) ? Number(v) : NaN;
  if (!Number.isFinite(n)) throw new Error(`not a number: ${String(v)}`);
  return n;
};

/** A price or a unit: a blank or zero one is a missing one, never "Rs 0". */
const positive = (v: unknown) => {
  const n = num(v);
  if (n <= 0) throw new Error(`not a price: ${String(v)}`);
  return n;
};

// Gold and silver: the Federation of Nepal Gold and Silver Dealers'
// Association (FENEGOSIDA), Dashboard/today.

export type Metal = "fine" | "tejabi" | "silver";

export interface MetalRate {
  metal: Metal;
  unit: "tola" | "10g";
  today: number;
  yesterday: number;
}

export interface GoldDay {
  date: string;
  rates: MetalRate[];
}

export function parseGold(json: unknown): GoldDay {
  if (!Array.isArray(json) || json.length === 0) throw new Error("gold: no rates");
  const rates: MetalRate[] = [];
  for (const r of json as Record<string, unknown>[]) {
    const name = String(r.rateType);
    const metal: Metal | null = name.includes("छापावाल") ? "fine" : name.includes("तेजाबी") ? "tejabi" : name.includes("चाँदी") ? "silver" : null;
    const unit = name.includes("तोला") ? "tola" : name.includes("ग्राम") ? "10g" : null;
    if (!metal || !unit) continue;
    // The source lists tejabi gold at Rs 1 while it has no rate: skip those.
    const today = num(r.todayBaseRatePerGram);
    if (metal === "tejabi" && today <= 1) continue;
    if (today <= 1) throw new Error(`gold: no rate for ${metal}`);
    rates.push({ metal, unit, today, yesterday: positive(r.yestardayBaseRatePerGram) });
  }
  if (!rates.some((r) => r.metal === "fine")) throw new Error("gold: no fine gold rate");
  return { date: nepalDate(String((json as Record<string, unknown>[])[0].todayDate)), rates };
}

// Exchange rates: Nepal Rastra Bank, forex/v1/app-rate.

export interface Currency {
  iso3: string;
  name: string;
  /** The rate is for this many units: 100 INR, 10 JPY. */
  unit: number;
  buy: number;
  sell: number;
}

export interface ForexDay {
  date: string;
  currencies: Currency[];
}

export function parseForex(json: unknown): ForexDay {
  if (!Array.isArray(json) || json.length === 0) throw new Error("forex: no rates");
  const rows = json as Record<string, unknown>[];
  const currencies = rows.map((r) => ({ iso3: String(r.iso3), name: String(r.name), unit: positive(r.unit), buy: positive(r.buy), sell: positive(r.sell) }));
  if (!currencies.some((c) => c.iso3 === "USD")) throw new Error("forex: no USD");
  const date = String(rows[0].date);
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error(`forex: no date: ${date}`);
  return { date, currencies };
}

// Fuel: Nepal Oil Corporation, fuel-prices. Prices differ by depot group.

export const FUELS = ["petrol", "diesel", "kerosene", "lp-gas"] as const;
export type Fuel = (typeof FUELS)[number];

export interface FuelGroup {
  id: number;
  /** The group's name as NOC writes it, "पहिलो वर्ग". */
  ne: string;
  places: { en: string; ne: string }[];
  prices: Record<Fuel, number>;
  /** When these prices took effect. */
  date: string;
}

interface FuelRow {
  fuel_type: { slug: string };
  location: { name: string; name_ne: string };
  fuel_category: { id: number; name_ne: string };
  price: string;
  price_date: string;
}

export function parseFuel(json: unknown): FuelGroup[] {
  const rows = (json as { data?: FuelRow[] })?.data;
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("fuel: no prices");
  const groups = new Map<number, FuelGroup>();
  // The latest price of each fuel in each group wins.
  const seen = new Map<string, string>();
  for (const r of rows) {
    const fuel = r.fuel_type.slug as Fuel;
    if (!FUELS.includes(fuel)) continue;
    const id = r.fuel_category.id;
    const date = r.price_date.slice(0, 10);
    let g = groups.get(id);
    if (!g) groups.set(id, (g = { id, ne: r.fuel_category.name_ne, places: [], prices: {} as Record<Fuel, number>, date }));
    if (!g.places.some((p) => p.en === r.location.name)) g.places.push({ en: r.location.name, ne: r.location.name_ne });
    const key = `${id}/${fuel}`;
    if ((seen.get(key) ?? "") < date) {
      seen.set(key, date);
      g.prices[fuel] = positive(r.price);
      if (g.date < date) g.date = date;
    }
  }
  const out = [...groups.values()].filter((g) => FUELS.every((f) => g.prices[f] !== undefined));
  if (!out.length) throw new Error("fuel: no complete group");
  // NOC names the groups first, second, third: list them in that order.
  const order = ["पहिलो", "दोस्रो", "तेस्रो"];
  const rank = (g: FuelGroup) => order.findIndex((o) => g.ne.startsWith(o)) >>> 0;
  return out.sort((a, b) => rank(a) - rank(b));
}

/**
 * Where each source is read from, at build time; deploy/nginx.conf's /api/*
 * read the same addresses. BIPAD's two (/alerts, .arch/0014) ask only for the
 * fields the page shows: 100 warnings come to about 20 KB, not 300.
 */
export const SOURCES = {
  gold: "https://api.fenegosida.org/api/website/v1/Dashboard/today",
  forex: "https://www.nrb.org.np/api/forex/v1/app-rate",
  fuel: "https://noc.org.np/api/fuel-prices",
  alerts: "https://bipadportal.gov.np/api/v1/alert/?limit=100&ordering=-created_on&public=true&fields=id,title,title_ne,description,reference_type,started_on,expire_on,created_on",
  incidents: "https://bipadportal.gov.np/api/v1/incident/?limit=20&ordering=-incident_on&fields=id,title,title_ne,incident_on,reported_on",
} as const;

/**
 * Reads a source at build time: 10 s, then null. A build never fails on a
 * publisher being down; the page then fills itself from /api/* in the
 * browser.
 */
export function fetchAtBuild<T>(name: keyof typeof SOURCES, parse: (json: unknown) => T): Promise<T | null> {
  // Both languages' pages ask: read each source once a build.
  if (!read.has(name)) read.set(name, readSource(name, parse));
  return read.get(name) as Promise<T | null>;
}

const read = new Map<string, Promise<unknown>>();

async function readSource<T>(name: keyof typeof SOURCES, parse: (json: unknown) => T): Promise<T | null> {
  try {
    const res = await fetch(SOURCES[name], { signal: AbortSignal.timeout(10_000), headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return parse(await res.json());
  } catch (e) {
    console.warn(`[prices] ${name} not read at build: ${(e as Error).message}`);
    return null;
  }
}
