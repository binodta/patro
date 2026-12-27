/**
 * /preeti, /unicode-to-preeti and /unicode: converts the input box into the
 * output box on every keystroke or paste. data-convert names the converter.
 */
import { preetiToUnicode } from "../../lib/unicode/preeti.ts";
import { romanToUnicode } from "../../lib/unicode/roman.ts";
import { unicodeToPreeti } from "../../lib/unicode/topreeti.ts";

const converters: Record<string, (text: string) => string> = { preeti: preetiToUnicode, topreeti: unicodeToPreeti, roman: romanToUnicode };

const box = document.querySelector<HTMLElement>("[data-convert]");
if (box) {
  const convert = converters[box.dataset.convert ?? ""] ?? romanToUnicode;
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
