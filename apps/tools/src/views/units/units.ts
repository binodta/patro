/** /units: typing in one box of a group rewrites the group's other boxes. */
import { digits } from "../../lib/format.ts";
import { parseAmount } from "../../lib/land/units.ts";
import { GRAMS, LITRES } from "../../lib/units/units.ts";

const form = document.querySelector<HTMLFormElement>("[data-units]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const error = form.querySelector("[data-error]") as HTMLElement;
  form.addEventListener("input", (e) => {
    const field = e.target as HTMLInputElement;
    const group = field.closest("fieldset") as HTMLElement;
    const table: Record<string, number> = group.dataset.kind === "weight" ? GRAMS : LITRES;
    const n = parseAmount(field.value);
    const bad = Number.isNaN(n);
    field.setAttribute("aria-invalid", String(bad));
    error.hidden = !bad;
    error.textContent = bad ? (form.dataset.invalid ?? "") : "";
    if (bad) return;
    const base = n * table[field.dataset.unit as string];
    for (const other of group.querySelectorAll<HTMLInputElement>("input")) {
      if (other !== field) other.value = digits(String(Number((base / table[other.dataset.unit as string]).toPrecision(6))), lang);
    }
  });
}
