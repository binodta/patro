/**
 * /preeti and /unicode: converts the input box into the output box on every
 * keystroke or paste. data-convert names the converter.
 */
import { preetiToUnicode } from "../../lib/unicode/preeti.ts";
import { romanToUnicode } from "../../lib/unicode/roman.ts";

const box = document.querySelector<HTMLElement>("[data-convert]");
if (box) {
  const convert = box.dataset.convert === "preeti" ? preetiToUnicode : romanToUnicode;
  const input = document.getElementById("u-in") as HTMLTextAreaElement;
  const output = document.getElementById("u-out") as HTMLTextAreaElement;
  const run = () => (output.value = convert(input.value));
  input.addEventListener("input", run);
  const clear = document.querySelector<HTMLButtonElement>("[data-clear]");
  if (clear) {
    clear.hidden = false;
    clear.addEventListener("click", () => {
      input.value = "";
      run();
      input.focus();
    });
  }
}
