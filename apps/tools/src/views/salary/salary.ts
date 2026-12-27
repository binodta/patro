/** /salary: recomputes the take-home pay and its table as the form changes. */
import { rupees } from "../../lib/format.ts";
import { parseAmount } from "../../lib/land/units.ts";
import { takeHome, type Scheme } from "../../lib/salary/salary.ts";
import { rows } from "./rows.ts";

const form = document.querySelector<HTMLFormElement>("[data-salary]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const error = document.querySelector("[data-error]") as HTMLElement;
  const out = (name: string) => document.querySelector(`[data-out="${name}"]`) as HTMLElement;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const run = () => {
    const amounts = ["basic", "allowances", "cit", "life", "health"].map((n) => parseAmount(field(n).value));
    const bad = amounts.some(Number.isNaN);
    error.hidden = !bad;
    error.textContent = bad ? (form.dataset.invalid ?? "") : "";
    if (bad) return;
    const [basic, allowances, cit, lifeInsurance, healthInsurance] = amounts;
    const scheme = (form.elements.namedItem("scheme") as HTMLSelectElement).value as Scheme;
    const r = takeHome({ basic, allowances, scheme, cit, lifeInsurance, healthInsurance, festival: field("festival").checked, woman: field("woman").checked });
    out("month").textContent = rupees(r.takeHomeMonth, lang);
    out("year").textContent = rupees(r.takeHomeYear, lang);
    out("rows").innerHTML = rows(r, lang, scheme);
  };
  form.addEventListener("input", run);
  form.addEventListener("change", run);
}
