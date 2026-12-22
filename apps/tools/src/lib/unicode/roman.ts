/**
 * Romanised Nepali into Devanagari, as people type it: "mero naam" is
 * मेरो नाम. Long vowels are doubled or capital (aa, ee/I, oo/U), retroflex
 * letters are capital (T ट, Th ठ, D ड, Dh ढ, N ण, Sh ष), and a consonant
 * followed by another joins it: "garnu" is गर्नु. A word's last consonant
 * keeps its inherent a, as Nepali writes it.
 */

const CONSONANTS: [string, string][] = [
  ["ksh", "क्ष"], ["chh", "छ"], ["gy", "ज्ञ"],
  ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"], ["Th", "ठ"], ["Dh", "ढ"], ["th", "थ"], ["dh", "ध"],
  ["ph", "फ"], ["bh", "भ"], ["Sh", "ष"], ["sh", "श"], ["NG", "ङ"], ["NY", "ञ"],
  ["k", "क"], ["g", "ग"], ["c", "च"], ["j", "ज"], ["T", "ट"], ["D", "ड"], ["N", "ण"], ["t", "त"], ["d", "द"],
  ["n", "न"], ["p", "प"], ["f", "फ"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["w", "व"],
  ["v", "व"], ["s", "स"], ["h", "ह"], ["x", "क्ष"], ["q", "क"], ["z", "ज"],
];

/** [typed, independent vowel, vowel sign]. "a" has no sign: it is inherent. */
const VOWELS: [string, string, string][] = [
  ["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["oo", "ऊ", "ू"],
  ["A", "आ", "ा"], ["I", "ई", "ी"], ["U", "ऊ", "ू"], ["R", "ऋ", "ृ"],
  ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
];

const OTHERS: [string, string][] = [
  ["M", "ं"], ["~", "ँ"], ["*", "ँ"], ["H", "ः"], ["..", "."], [".", "।"], ["OM", "ॐ"],
  ["0", "०"], ["1", "१"], ["2", "२"], ["3", "३"], ["4", "४"], ["5", "५"], ["6", "६"], ["7", "७"], ["8", "८"], ["9", "९"],
];

const startsWith = (text: string, i: number, list: [string, ...string[]][]) => list.find(([k]) => text.startsWith(k, i));

export function romanToUnicode(text: string): string {
  let out = "";
  let afterConsonant = false; // the last letter was a consonant with no vowel yet
  let i = 0;
  while (i < text.length) {
    const c = startsWith(text, i, CONSONANTS);
    if (c) {
      if (afterConsonant) out += "्";
      out += c[1];
      afterConsonant = true;
      i += c[0].length;
      continue;
    }
    const v = startsWith(text, i, VOWELS) as [string, string, string] | undefined;
    if (v) {
      out += afterConsonant ? v[2] : v[1];
      afterConsonant = false;
      i += v[0].length;
      continue;
    }
    const o = startsWith(text, i, OTHERS);
    out += o ? o[1] : text[i];
    afterConsonant = false;
    i += o ? o[0].length : 1;
  }
  return out;
}
