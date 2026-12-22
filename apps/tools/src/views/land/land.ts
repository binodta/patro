/**
 * The converter (components/Converter.astro). Typing in one group (hill,
 * Terai, or square feet and metres) works out the area in square feet and
 * rewrites every other group. The arithmetic is lib/units.ts, tested there.
 *
 * Within a group the boxes add up (2 ropani 5 aana). When typing moves to
 * another group, that group's other boxes still hold numbers worked out
 * from the last one, so they are set to 0 first: typing 1 in bigha means
 * 1 bigha, not 1 bigha plus a leftover 3 kattha.
 */
import { amount, decimalsFor, digits, plain } from "../../lib/format.ts";
import type { Locale } from "../../lib/site.ts";
import { fromSqft, hillToSqft, parseAmount, sqftToHill, sqftToTerai, teraiToSqft, type Unit } from "../../lib/land/units.ts";

for (const form of document.querySelectorAll<HTMLFormElement>("[data-land]")) {
  const lang = (form.dataset.lang === "en" ? "en" : "ne") as Locale;
  const input = (unit: Unit) => form.querySelector<HTMLInputElement>(`[data-unit="${unit}"]`) as HTMLInputElement;
  const read = (unit: Unit) => parseAmount(input(unit).value);
  const error = form.querySelector<HTMLElement>("[data-error]") as HTMLElement;
  const show = (n: number) => digits(plain(n, decimalsFor(n)), lang);

  let active: string | undefined;
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", (e) => {
    const field = e.target as HTMLInputElement;
    const group = field.closest<HTMLElement>("[data-group]")?.dataset.group;
    const unit = field.dataset.unit as Unit;
    if (group !== active) {
      active = group;
      for (const other of form.querySelectorAll<HTMLInputElement>(`[data-group="${group}"] input`)) {
        if (other !== field && group !== "metric") other.value = digits("0", lang);
      }
    }
    let sqft: number;
    if (group === "hill") sqft = hillToSqft({ ropani: read("ropani"), aana: read("aana"), paisa: read("paisa"), daam: read("daam") });
    else if (group === "terai") sqft = teraiToSqft({ bigha: read("bigha"), kattha: read("kattha"), dhur: read("dhur") });
    else sqft = unit === "sqm" ? read("sqm") / fromSqft(1, "sqm") : read("sqft");

    const bad = Number.isNaN(parseAmount(field.value));
    field.setAttribute("aria-invalid", String(bad));
    error.hidden = !bad;
    error.textContent = bad ? (form.dataset.invalid ?? "") : "";
    if (bad || Number.isNaN(sqft)) return;

    const set = (u: Unit, n: number) => {
      if (input(u) !== field) input(u).value = show(n);
    };
    if (group !== "hill") {
      const h = sqftToHill(sqft);
      set("ropani", h.ropani), set("aana", h.aana), set("paisa", h.paisa), set("daam", h.daam);
    }
    if (group !== "terai") {
      const t = sqftToTerai(sqft);
      set("bigha", t.bigha), set("kattha", t.kattha), set("dhur", t.dhur);
    }
    set("sqft", sqft);
    set("sqm", fromSqft(sqft, "sqm"));
    (form.querySelector('[data-out="acre"]') as HTMLElement).textContent = amount(fromSqft(sqft, "acre"), lang);
    (form.querySelector('[data-out="hectare"]') as HTMLElement).textContent = amount(fromSqft(sqft, "hectare"), lang);
  });
}
