/** /gold: today's rates from /api/gold, and the cost of a weight at them. */
import { adDate, money } from "../../lib/format.ts";
import { parseAmount } from "../../lib/land/units.ts";
import { parseGold, type GoldDay } from "../../lib/prices/prices.ts";
import { live } from "../../scripts/live.ts";

const form = document.querySelector<HTMLFormElement>("[data-gold-calc]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const words = JSON.parse(document.querySelector("[data-gold-words]")?.textContent ?? "{}");
  let day = JSON.parse(document.querySelector("[data-gold-json]")?.textContent ?? "null") as GoldDay | null;
  const perTola = (metal: string) => day?.rates.find((r) => r.metal === metal && r.unit === "tola")?.today ?? NaN;

  const cost = () => {
    const tola = parseAmount((form.elements.namedItem("tola") as HTMLInputElement).value);
    const lal = parseAmount((form.elements.namedItem("lal") as HTMLInputElement).value);
    const weight = tola + lal / 100;
    for (const metal of ["fine", "silver"]) {
      const el = document.querySelector(`[data-cost="${metal}"]`) as HTMLElement;
      const price = weight * perTola(metal);
      el.textContent = Number.isFinite(price) ? money(price, lang) : "—";
    }
  };

  const change = (today: number, yesterday: number) => {
    const d = today - yesterday;
    if (Math.abs(d) < 0.005) return words.same;
    const dir = d > 0 ? `▲ ${words.up}` : `▼ ${words.down}`;
    return lang === "en" ? `${dir} Rs ${money(Math.abs(d), lang)} ${words.from}` : `${words.from} रु. ${money(Math.abs(d), lang)} ${dir}`;
  };

  form.addEventListener("input", cost);
  void live("/api/gold", parseGold, (fresh) => {
    day = fresh;
    (document.querySelector("[data-date]") as HTMLElement).textContent = adDate(fresh.date, lang);
    (document.querySelector("[data-date-label]") as HTMLElement).hidden = false;
    for (const r of fresh.rates) {
      const key = `${r.metal}-${r.unit}`;
      const rateEl = document.querySelector(`[data-rate="${key}"]`);
      const changeEl = document.querySelector(`[data-change="${key}"]`);
      if (rateEl) rateEl.textContent = money(r.today, lang);
      if (changeEl) changeEl.textContent = change(r.today, r.yesterday);
    }
    cost();
  });
}
