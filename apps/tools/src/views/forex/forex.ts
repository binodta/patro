/** /forex: today's rates from /api/forex, and the converter at them. */
import { adDate, digits, money } from "../../lib/format.ts";
import { parseAmount } from "../../lib/land/units.ts";
import { parseForex, type ForexDay } from "../../lib/prices/prices.ts";
import { live } from "../../scripts/live.ts";

const form = document.querySelector<HTMLFormElement>("[data-forex]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  let day = JSON.parse(document.querySelector("[data-forex-json]")?.textContent ?? "null") as ForexDay | null;
  const select = form.elements.namedItem("currency") as HTMLSelectElement;
  const out = (name: string) => document.querySelector(`[data-out="${name}"]`) as HTMLElement;

  const convert = () => {
    const amount = parseAmount((form.elements.namedItem("amount") as HTMLInputElement).value);
    const c = day?.currencies.find((c) => c.iso3 === select.value);
    const ok = c && Number.isFinite(amount);
    out("buy").textContent = ok ? money((amount * c.buy) / c.unit, lang) : "—";
    out("sell").textContent = ok ? money((amount * c.sell) / c.unit, lang) : "—";
  };

  form.addEventListener("input", convert);
  void live("/api/forex", parseForex, (fresh) => {
    day = fresh;
    (document.querySelector("[data-date]") as HTMLElement).textContent = adDate(fresh.date, lang);
    (document.querySelector("[data-date-label]") as HTMLElement).hidden = false;
    // A build with no rates has an empty list: fill it.
    if (select.options.length === 0) {
      for (const c of fresh.currencies) select.add(new Option(`${c.iso3} · ${c.name}`, c.iso3, false, c.iso3 === "USD"));
    }
    const rows = document.querySelector("[data-rows]") as HTMLTableSectionElement;
    if (!rows.children.length) {
      for (const c of fresh.currencies) {
        const tr = rows.insertRow();
        const th = document.createElement("th");
        th.scope = "row";
        th.innerHTML = `<span class="iso"></span> `;
        (th.firstChild as HTMLElement).textContent = c.iso3;
        th.append(c.name);
        tr.append(th);
        for (const [attr, text] of [["", digits(String(c.unit), lang)], ["data-buy", ""], ["data-sell", ""]]) {
          const td = tr.insertCell();
          if (attr) td.setAttribute(attr, c.iso3);
          td.textContent = text;
        }
      }
    }
    for (const c of fresh.currencies) {
      const buy = document.querySelector(`[data-buy="${c.iso3}"]`);
      const sell = document.querySelector(`[data-sell="${c.iso3}"]`);
      if (buy) buy.textContent = money(c.buy, lang);
      if (sell) sell.textContent = money(c.sell, lang);
    }
    convert();
  });
}
