/**
 * /embed/gold's one moving part: when the rates in the page are not today's
 * in Nepal, ask this site's cached proxy for today's (.arch/0018). If that
 * fails, the widget keeps what it has, under its own date.
 */
import { nepalDay } from "@patro/core";
import { adDate, rupees } from "../../lib/format.ts";
import { parseGold, type GoldDay } from "../../lib/prices/prices.ts";
import { live } from "../../scripts/live.ts";

const root = document.querySelector<HTMLElement>("[data-gold-embed]");
if (root) {
  const lang = root.dataset.lang === "en" ? "en" : "ne";
  const words = JSON.parse(document.querySelector("[data-gold-words]")?.textContent ?? "{}");
  const built = JSON.parse(document.querySelector("[data-gold-json]")?.textContent ?? "null") as GoldDay | null;
  const change = (today: number, yesterday: number) => {
    const d = today - yesterday;
    return Math.abs(d) < 0.005 ? words.same : `${d > 0 ? words.up : words.down} ${rupees(Math.abs(d), lang)}`;
  };
  if (!built || built.date !== nepalDay(Date.now())) {
    void live("/api/gold", parseGold, (day) => {
      if (built && day.date < built.date) return;
      root.querySelector<HTMLElement>("[data-date]")!.textContent = adDate(day.date, lang);
      for (const r of day.rates) {
        const key = `${r.metal}-${r.unit}`;
        const rate = root.querySelector(`[data-rate="${key}"]`);
        const delta = root.querySelector(`[data-change="${key}"]`);
        if (rate) rate.textContent = rupees(r.today, lang);
        if (delta) delta.textContent = change(r.today, r.yesterday);
      }
    });
  }
}
