/**
 * Amounts in words, in the South Asian system Nepal writes cheques in:
 * hundred, thousand, lakh (1,00,000), crore (1,00,00,000), arab and kharab.
 * Nepali words for 1 to 99 are irregular, so they are listed, as the Nepali
 * curriculum spells them.
 */

const NE_1_99 = [
  "", "एक", "दुई", "तीन", "चार", "पाँच", "छ", "सात", "आठ", "नौ", "दश",
  "एघार", "बाह्र", "तेह्र", "चौध", "पन्ध्र", "सोह्र", "सत्र", "अठार", "उन्नाइस", "बीस",
  "एक्काइस", "बाइस", "तेइस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताइस", "अठ्ठाइस", "उनन्तीस", "तीस",
  "एकतीस", "बत्तीस", "तेत्तीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अठतीस", "उनन्चालीस", "चालीस",
  "एकचालीस", "बयालीस", "त्रिचालीस", "चवालीस", "पैंतालीस", "छयालीस", "सतचालीस", "अठचालीस", "उनन्चास", "पचास",
  "एकाउन्न", "बाउन्न", "त्रिपन्न", "चउन्न", "पचपन्न", "छपन्न", "सन्ताउन्न", "अन्ठाउन्न", "उनन्साठी", "साठी",
  "एकसट्ठी", "बयसट्ठी", "त्रिसट्ठी", "चौंसट्ठी", "पैंसट्ठी", "छयसट्ठी", "सतसट्ठी", "अठसट्ठी", "उनन्सत्तरी", "सत्तरी",
  "एकहत्तर", "बहत्तर", "त्रिहत्तर", "चौहत्तर", "पचहत्तर", "छयहत्तर", "सतहत्तर", "अठहत्तर", "उनासी", "असी",
  "एकासी", "बयासी", "त्रियासी", "चौरासी", "पचासी", "छयासी", "सतासी", "अठासी", "उनान्नब्बे", "नब्बे",
  "एकान्नब्बे", "बयान्नब्बे", "त्रियान्नब्बे", "चौरान्नब्बे", "पन्चानब्बे", "छयान्नब्बे", "सन्तान्नब्बे", "अन्ठान्नब्बे", "उनान्सय",
];

const EN_ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

const en1_99 = (n: number) => (n < 20 ? EN_ONES[n] : EN_TENS[Math.floor(n / 10)] + (n % 10 ? "-" + EN_ONES[n % 10] : ""));

/** The scales above a hundred, largest first: each takes two digits. */
const SCALES: [number, string, string][] = [
  [1e11, "खर्ब", "kharab"],
  [1e9, "अर्ब", "arab"],
  [1e7, "करोड", "crore"],
  [1e5, "लाख", "lakh"],
  [1e3, "हजार", "thousand"],
];

/** The largest whole number this spells: 99 kharab and the rest. */
export const MAX = 1e13 - 1;

/** A whole number from 0 to MAX in words: 125350 → "एक लाख पच्चीस हजार तीन सय पचास". */
export function inWords(n: number, lang: "ne" | "en"): string {
  if (!Number.isInteger(n) || n < 0 || n > MAX) throw new RangeError(`out of range: ${n}`);
  if (n === 0) return lang === "ne" ? "शून्य" : "zero";
  const small = (k: number) => (lang === "ne" ? NE_1_99[k] : en1_99(k));
  const parts: string[] = [];
  let rest = n;
  for (const [size, ne, en] of SCALES) {
    const k = Math.floor(rest / size);
    if (k) parts.push(`${small(k)} ${lang === "ne" ? ne : en}`);
    rest %= size;
  }
  const hundreds = Math.floor(rest / 100);
  if (hundreds) parts.push(`${small(hundreds)} ${lang === "ne" ? "सय" : "hundred"}`);
  if (rest % 100) parts.push(small(rest % 100));
  return parts.join(" ");
}

/**
 * An amount of rupees as written on a cheque: rupees in words, paisa if any,
 * and "only". 125350.5 → "Rupees one lakh twenty-five thousand three hundred
 * fifty and fifty paisa only".
 */
export function chequeWords(amount: number, lang: "ne" | "en"): string {
  const paisaTotal = Math.round(amount * 100);
  const rupees = Math.floor(paisaTotal / 100);
  const paisa = paisaTotal % 100;
  if (lang === "ne") {
    const r = `रुपैयाँ ${inWords(rupees, "ne")}`;
    return (paisa ? `${r} र ${inWords(paisa, "ne")} पैसा` : r) + " मात्र";
  }
  const r = `Rupees ${inWords(rupees, "en")}`;
  return (paisa ? `${r} and ${inWords(paisa, "en")} paisa` : r) + " only";
}
