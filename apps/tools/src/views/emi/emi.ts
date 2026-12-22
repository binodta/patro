/** /emi: recomputes the instalment, the sums and the yearly table as the form changes. */
import { digits, rupees } from "../../lib/format.ts";
import { emi, schedule } from "../../lib/emi/emi.ts";
import { parseAmount } from "../../lib/land/units.ts";

const form = document.querySelector<HTMLFormElement>("[data-emi]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const error = document.querySelector("[data-error]") as HTMLElement;
  const out = (name: string) => document.querySelector(`[data-out="${name}"]`) as HTMLElement;
  const read = (name: string) => parseAmount((form.elements.namedItem(name) as HTMLInputElement).value);
  form.addEventListener("input", () => {
    const principal = read("principal");
    const annualRate = read("rate");
    const months = Math.round(read("years") * 12);
    const bad = !(principal > 0) || Number.isNaN(annualRate) || annualRate > 100 || !(months > 0) || months > 600;
    error.hidden = !bad;
    error.textContent = bad ? (form.dataset.invalid ?? "") : "";
    if (bad) return;
    const loan = { principal, annualRate, months };
    const pay = emi(loan);
    out("emi").textContent = rupees(pay, lang);
    out("interest").textContent = rupees(pay * months - principal, lang);
    out("total").textContent = rupees(pay * months, lang);
    out("rows").innerHTML = schedule(loan)
      .map((r) => `<tr><th scope="row">${digits(String(r.year), lang)}</th><td>${rupees(r.principal, lang)}</td><td>${rupees(r.interest, lang)}</td><td>${rupees(r.balance, lang)}</td></tr>`)
      .join("");
  });
}
