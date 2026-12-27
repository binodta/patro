/**
 * Unicode Devanagari into the keys of the Preeti font: the reverse of
 * preeti.ts (.arch/0008). Each syllable is put back in the font's typing
 * order: ि before its consonant cluster, the reph ({) after the syllable it
 * sits on, and फ, झ, ऊ, क्र, क्त as a letter plus the hook (m). Half letters
 * use the font's half-letter keys; a letter with none is typed whole and
 * joined with the halant key (\), or with | (्र) and Ø (्य). Text with no
 * Preeti key (English letters, symbols) is left as it is. Every output is
 * tested to read back through preetiToUnicode as the text it came from.
 */

/** Whole letters, and the half letter where the font has a key for it. */
const LETTERS: Record<string, [full: string, half?: string]> = {
  क: ["s", "S"], ख: ["v", "V"], ग: ["u", "U"], घ: ["3", "£"], ङ: ["ª"],
  च: ["r", "R"], छ: ["5"], ज: ["h", "H"], झ: ["em", "‰"], ञ: ["`", "~"],
  ट: ["6"], ठ: ["7"], ड: ["8"], ढ: ["9"], ण: ["0f", "0"],
  त: ["t", "T"], थ: ["y", "Y"], द: ["b"], ध: ["w", "W"], न: ["g", "G"],
  प: ["k", "K"], फ: ["km", "ˆ"], ब: ["a", "A"], भ: ["e", "E"], म: ["d", "D"],
  य: ["o"], र: ["/"], ल: ["n", "N"], व: ["j", "J"],
  श: ["z", "Z"], ष: ["if", "i"], स: [";", ":"], ह: ["x", "X"],
};

/**
 * Conjuncts the font draws with a key of their own, longest first. A
 * conjunct with a half key is typed with it before another consonant.
 */
const CONJUNCTS: [string, [full: string, half?: string]][] = [
  ["क्ष", ["If", "I"]], ["ज्ञ", ["1", "¡"]], ["त्र", ["q"]], ["त्त", ["Q"]], ["क्र", ["qm"]], ["क्त", ["Qm"]],
  ["श्र", [">"]], ["द्द", ["2"]], ["द्ध", ["4"]], ["द्य", ["B"]], ["द्व", ["å"]], ["द्म", ["ß"]], ["द्घ", ["¢"]],
  ["ट्ट", ["§"]], ["ट्ठ", ["Ý"]], ["ठ्ठ", ["¶"]], ["ड्ड", ["•"]],
  ["ङ्ग", ["Ë"]], ["ङ्क", ["Í"]], ["ङ्ख", ["Î"]], ["ङ्ढ", ["°"]],
];

const VOWELS: Record<string, string> = {
  अ: "c", आ: "cf", इ: "O", ई: "O{", उ: "p", ऊ: "pm", ऋ: "C", ए: "P", ऐ: "P]", ओ: "cf]", औ: "cf}",
};

const SIGNS: Record<string, string> = {
  "ा": "f", "ि": "l", "ी": "L", "ु": "'", "ू": '"', "ृ": "[", "े": "]", "ै": "}", "ो": "f]", "ौ": "f}",
  "ं": "+", "ँ": "F", "ः": "M", "्": "\\", "ॅ": "‘",
};

const OTHER: Record<string, string> = {
  "०": ")", "१": "!", "२": "@", "३": "#", "४": "$", "५": "%", "६": "^", "७": "&", "८": "*", "९": "(",
  // Preeti has no Latin digits: its number keys draw letters, so they become Nepali digits.
  "0": ")", "1": "!", "2": "@", "3": "#", "4": "$", "5": "%", "6": "^", "7": "&", "8": "*", "9": "(",
  "।": ".", "॥": "..", "ॐ": "ç", "ऽ": "˜", "(": "-", ")": "_", ".": "=", "?": "<", "/": "÷", "+": "±",
  "!": "Û", ";": "Ù", "=": "Ö", "%": "Ü", ":": "M", "'": "Ú", "’": "Ú", "‘": "…", "“": "æ", "”": "Æ", '"': "æ", "×": "×",
};

const isConsonant = (ch: string | undefined) => !!ch && ch >= "क" && ch <= "ह" && ch in LETTERS;
const HALANT = "्";
const ZWJ = "\u200d";
const ZWNJ = "\u200c";
const NUKTA = "़";

interface Part {
  /** The letter or conjunct, in Unicode. */
  text: string;
  keys: [full: string, half?: string];
  /** Joined by a halant to what follows. */
  joined: boolean;
}

/** Reads the consonants of one cluster from `i`, joining conjuncts the font draws. */
function readCluster(s: string, i: number): { parts: Part[]; end: number; finalHalant: boolean } {
  const parts: Part[] = [];
  let finalHalant = false;
  for (;;) {
    let text = "";
    let keys: [string, string?] | undefined;
    for (const [c, k] of CONJUNCTS) {
      if (s.startsWith(c, i)) {
        text = c;
        keys = k;
        break;
      }
    }
    if (!keys) {
      text = s[i];
      keys = LETTERS[text];
    }
    i += text.length;
    if (s[i] === NUKTA) i++;
    let joined = false;
    if (s[i] === HALANT) {
      let j = i + 1;
      if (s[j] === ZWJ || s[j] === ZWNJ) j++;
      if (isConsonant(s[j])) {
        joined = true;
        i = j;
      } else {
        finalHalant = true;
        i = j;
      }
    }
    parts.push({ text, keys, joined });
    if (!joined) return { parts, end: i, finalHalant };
  }
}

/** The keys of a cluster's consonants. */
function clusterKeys(parts: Part[], finalHalant: boolean, signs: string): string {
  let out = "";
  for (let k = 0; k < parts.length; k++) {
    const { text, keys, joined } = parts[k];
    const [full, half] = keys;
    const next = parts[k + 1];
    if (joined && next?.text === "र") {
      // A rakar hangs below letters with no stem (ट ठ ड ढ), and to the right of the rest.
      out += full + ("टठडढ".includes(text) ? "«" : "|");
      k++;
      if (!parts[k].joined) break;
      // र joined to a further consonant: very rare; type it whole with a halant.
      out += "\\";
    } else if (joined && next?.text === "य" && !half) {
      out += full + "Ø";
      k++;
      if (!parts[k].joined) break;
      out += "\\";
    } else if (joined || (k === parts.length - 1 && finalHalant)) {
      out += half ?? full + "\\";
    } else if (text === "र" && signs.startsWith("ु")) {
      out += "?";
      signs = signs.slice(1);
    } else if (text === "र" && signs.startsWith("ू")) {
      out += "¿";
      signs = signs.slice(1);
    } else {
      out += full;
    }
  }
  return out + [...signs].map((c) => SIGNS[c] ?? c).join("");
}

const SIGN_CHARS = /[ािीुूृेैोौंँःॅ]/;

export function unicodeToPreeti(text: string): string {
  const s = text.normalize("NFC");
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    // र्‍ (र् with a joiner) is the r of पुर्‍याउनु, not a reph.
    if (ch === "र" && s[i + 1] === HALANT && s[i + 2] === ZWJ) {
      out += "¥";
      i += 3;
      continue;
    }
    if (isConsonant(ch)) {
      // A reph: र् above the next syllable, typed after it.
      const reph = ch === "र" && s[i + 1] === HALANT && isConsonant(s[i + 2]);
      if (reph) i += 2;
      const { parts, end, finalHalant } = readCluster(s, i);
      i = end;
      let signs = "";
      while (i < s.length && SIGN_CHARS.test(s[i])) signs += s[i++];
      // ि goes before the whole cluster.
      const ikar = signs.includes("ि");
      if (ikar) signs = signs.replace("ि", "");
      out += (ikar ? "l" : "") + clusterKeys(parts, finalHalant, signs) + (reph ? "{" : "");
      continue;
    }
    if (ch in VOWELS) {
      out += VOWELS[ch];
      i++;
      continue;
    }
    if (ch === ZWJ || ch === ZWNJ || ch === NUKTA) {
      i++;
      continue;
    }
    out += SIGNS[ch] ?? OTHER[ch] ?? ch;
    i++;
  }
  return out;
}
