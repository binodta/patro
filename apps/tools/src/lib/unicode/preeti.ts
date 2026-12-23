/**
 * Text typed in the Preeti font into Unicode Devanagari. Preeti put
 * Devanagari glyphs on ASCII codes, so its text is ASCII letters on disk:
 * "g]kfn" is नेपाल. The key layout is the font's; the conversion is ours
 * (.arch/0008). After mapping each key, the font's typing order is undone:
 * ि is typed before its consonant, the reph (र्) after its syllable, and
 * फ, झ, ऊ, क्र, क्त are drawn as a letter plus a hook.
 */

const REPH = "\uE001"; // "{": र् above the syllable before it
const HOOK = "\uE002"; // "m": the hook that turns प into फ

const KEYS: Record<string, string> = {
  a: "ब", b: "द", c: "अ", d: "म", e: "भ", f: "ा", g: "न", h: "ज", i: "ष्", j: "व", k: "प", l: "ि", m: HOOK,
  n: "ल", o: "य", p: "उ", q: "त्र", r: "च", s: "क", t: "त", u: "ग", v: "ख", w: "ध", x: "ह", y: "थ", z: "श",
  A: "ब्", B: "द्य", C: "ऋ", D: "म्", E: "भ्", F: "ँ", G: "न्", H: "ज्", I: "क्ष्", J: "व्", K: "प्", L: "ी", M: "ः",
  N: "ल्", O: "इ", P: "ए", Q: "त्त", R: "च्", S: "क्", T: "त्", U: "ग्", V: "ख्", W: "ध्", X: "ह्", Y: "थ्", Z: "श्",
  "1": "ज्ञ", "2": "द्द", "3": "घ", "4": "द्ध", "5": "छ", "6": "ट", "7": "ठ", "8": "ड", "9": "ढ", "0": "ण्",
  "!": "१", "@": "२", "#": "३", $: "४", "%": "५", "^": "६", "&": "७", "*": "८", "(": "९", ")": "०",
  "`": "ञ", "~": "ञ्", "-": "(", _: ")", "=": ".", "+": "ं", "[": "ृ", "]": "े", "{": REPH, "}": "ै",
  "\\": "्", "|": "्र", ";": "स", ":": "स्", "'": "ु", '"': "ू", "<": "?", ".": "।", ">": "श्र", "/": "र", "?": "रु",
  // Keys typed with Alt codes.
  "÷": "/", "×": "×", "ç": "ॐ", "ß": "द्म", "Û": "!", "Ë": "ङ्ग", "¿": "रू", "§": "ट्ट", "£": "घ्", "•": "ड्ड",
  "«": "्र", "„": "ध्र", "æ": "“", "Æ": "”", "Ö": "=", "Ú": "’", "ˆ": "फ्", "Î": "ङ्ख", "¶": "ठ्ठ", "¢": "द्घ",
  "ª": "ङ", "å": "द्व", "Ý": "ट्ठ", "Ù": ";", "Å": "हृ", "Í": "ङ्क", "±": "+", "¥": "र्\u200d", "¡": "ज्ञ्", "©": "र",
  "‘": "ॅ", "‰": "झ्", "˜": "ऽ", "Ø": "्य", "Ì": "न्न", "´": "झ", "°": "ङ्ढ", "¤": "झ्", "…": "‘", "Ü": "%",
};

const C = "[क-ह]"; // a consonant
const H = "्\u200d?"; // a halant, and the joiner that keeps र्‍ (पुर्‍याउनु) from becoming a reph
const SIGNS = "[ािीुूृेैोौंँः]"; // vowel signs and nasals that follow a consonant

const HOOKED: Record<string, string> = { "त्र": "क्र", "त्त": "क्त", "प्": "फ्", "भ्": "झ्", "प": "फ", "भ": "झ", "उ": "ऊ" };

const RULES: [RegExp, string | ((...m: string[]) => string)][] = [
  // The hook joins the letter before it, over any vowel sign typed between.
  [new RegExp(`(त्र|त्त|प्|भ्|प|भ|उ)(${SIGNS}*)${HOOK}`, "g"), (_, l, signs) => HOOKED[l] + signs],
  [new RegExp(HOOK, "g"), ""],
  // A half letter and ा make the full letter: "Sf" is क.
  [/्ा/g, ""],
  [new RegExp(`इ${REPH}`, "g"), "ई"],
  // ि moves after the consonant cluster that follows it.
  [new RegExp(`ि((?:${C}${H})*${C})`, "g"), "$1ि"],
  // The reph moves before the syllable (cluster and signs) it was typed after.
  [new RegExp(`((?:${C}${H})*${C}${SIGNS}*)${REPH}`, "g"), "र्$1"],
  [new RegExp(REPH, "g"), "र्"],
  // Nasals typed before a vowel sign go after it.
  [/([ंँ])([ािीुूृेैोौः]+)/g, "$2$1"],
  [/ेा/g, "ाे"],
  [/ैा/g, "ाै"],
  [/अाे/g, "ओ"],
  [/अाै/g, "औ"],
  [/अा/g, "आ"],
  [/एे/g, "ऐ"],
  [/ाे/g, "ो"],
  [/ाै/g, "ौ"],
  [/([ेैुूं])\1/g, "$1"],
];

export function preetiToUnicode(text: string): string {
  let s = "";
  for (const ch of text) s += KEYS[ch] ?? ch;
  for (const [re, to] of RULES) s = s.replace(re, to as string);
  return s;
}
