/** /words: rewrites the figure and both cheque lines as the amount is typed. */
import { money } from "../../lib/format.ts";
import { parseAmount } from "../../lib/land/units.ts";
import { MAX, chequeWords } from "../../lib/words/words.ts";

const form = document.querySelector<HTMLFormElement>("[data-words]");
if (form) {
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const input = form.querySelector("input") as HTMLInputElement;
  const error = document.querySelector("[data-error]") as HTMLElement;
  const set = (id: string, text: string) => ((document.getElementById(id) as HTMLElement).textContent = text);
  const show = () => {
    const n = parseAmount(input.value);
    const bad = Number.isNaN(n) || n > MAX;
    error.hidden = !bad;
    error.textContent = Number.isNaN(n) ? (form.dataset.invalid ?? "") : bad ? (form.dataset.tooBig ?? "") : "";
    input.setAttribute("aria-invalid", String(bad));
    if (bad) return;
    set("w-figure", money(n, lang));
    set("w-ne", chequeWords(n, "ne"));
    set("w-en", chequeWords(n, "en"));
  };
  input.addEventListener("input", show);
}
