/** /tax: recomputes the tax and the slab table as the form changes. */
import { digits, rupees } from "../../lib/format.ts";
import { parseAmount } from "../../lib/land/units.ts";
import { incomeTax } from "../../lib/tax/tax.ts";

const form = document.querySelector<HTMLFormElement>("[data-tax]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const en = lang === "en";
  const error = document.querySelector("[data-error]") as HTMLElement;
  const out = (name: string) => document.querySelector(`[data-out="${name}"]`) as HTMLElement;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const band = (from: number, to: number) =>
    to === Infinity ? (en ? `Above ${rupees(from, lang)}` : `${rupees(from, lang)} भन्दा माथि`) : `${rupees(from, lang)} – ${rupees(to, lang)}`;
  const run = () => {
    const amounts = ["income", "retirement", "life", "health"].map((n) => parseAmount(field(n).value));
    const bad = amounts.some(Number.isNaN);
    error.hidden = !bad;
    error.textContent = bad ? (form.dataset.invalid ?? "") : "";
    if (bad) return;
    const [income, retirement, lifeInsurance, healthInsurance] = amounts;
    const r = incomeTax({ income, retirement, lifeInsurance, healthInsurance, ssf: field("ssf").checked, woman: field("woman").checked });
    out("tax").textContent = rupees(r.tax, lang);
    out("monthly").textContent = rupees(r.tax / 12, lang);
    out("taxable").textContent = rupees(r.taxable, lang);
    out("deductions").textContent = rupees(r.deductions, lang);
    out("rebate").textContent = rupees(r.rebate, lang);
    out("rows").innerHTML = r.rows
      .map((row) => `<tr><th scope="row">${band(row.from, row.to)}</th><td>${digits(`${Math.round(row.rate * 100)}%`, lang)}</td><td>${rupees(row.taxed, lang)}</td><td>${rupees(row.tax, lang)}</td></tr>`)
      .join("");
  };
  form.addEventListener("input", run);
  form.addEventListener("change", run);
}
