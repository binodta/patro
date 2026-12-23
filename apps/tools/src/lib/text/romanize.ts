/**
 * Nepali (Devanagari) into plain Roman letters, as names are written in
 * passports and forms: राम बहादुर → Ram Bahadur. No accents. The inherent
 * a of a word's last letter is dropped, as Nepali is spoken (नेपाल is
 * Nepal), unless the word is one letter or ends in a joined pair (मन्त्र).
 * Spellings for names vary: this gives the common one, to be checked.
 */

const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ng", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n", त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", व: "v", श: "sh",
  ष: "sh", स: "s", ह: "h", ळ: "l", "ड़": "r", "ढ़": "rh",
};
const VOWELS: Record<string, string> = {
  अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au",
};
const SIGNS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};
const HALANT = "्";
const LABIALS = "पफबभम";

function word(w: string): string {
  const chars = [...w.normalize("NFC")];
  let out = "";
  let pending = false; // a consonant waiting for its vowel
  let joined = false; // the pending consonant follows a halant
  let letters = 0;
  let lastJoined = false;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const next = chars[i + 1];
    if (c === "ज" && next === HALANT && chars[i + 2] === "ञ") {
      // ज्ञ is said, and written in names, gy: ज्ञान Gyan.
      if (pending) out += "a";
      out += "gy";
      lastJoined = pending = true;
      joined = false;
      letters++;
      i += 2;
    } else if (c in CONSONANTS) {
      if (pending) out += "a";
      // व: b at a word's start (विष्णु Bishnu), w after a joined letter (स्वर swar).
      // ष before ट or ठ is written s (श्रेष्ठ Shrestha).
      const afterNext = chars[i + 2];
      if (c === "ष" && next === HALANT && (afterNext === "ट" || afterNext === "ठ")) out += "s";
      else out += c === "व" ? (out === "" ? "b" : joined ? "w" : "v") : CONSONANTS[c];
      lastJoined = joined;
      pending = true;
      joined = false;
      letters++;
    } else if (c === HALANT) {
      pending = false;
      joined = true;
    } else if (c in SIGNS) {
      out += SIGNS[c];
      pending = false;
    } else if (c in VOWELS) {
      if (pending) out += "a";
      out += VOWELS[c];
      pending = false;
      letters++;
    } else if (c === "ं" || c === "ँ") {
      if (pending) out += "a";
      out += c === "ं" && next && LABIALS.includes(next) ? "m" : "n";
      pending = false;
    } else if (c === "ः") {
      if (pending) out += "a";
      out += "h";
      pending = false;
    } else if (c === "़") {
      continue;
    } else {
      if (pending) out += "a";
      pending = false;
      out += c >= "०" && c <= "९" ? String(c.charCodeAt(0) - 0x966) : c === "।" ? "." : c;
    }
  }
  // The inherent a at the end: kept for a one-letter word or a joined pair.
  if (pending && (letters === 1 || lastJoined)) out += "a";
  return out;
}

export function romanize(text: string, capitalise = true): string {
  return text
    .split(/(\s+)/)
    .map((w) => {
      const r = word(w);
      return capitalise ? r.charAt(0).toUpperCase() + r.slice(1) : r;
    })
    .join("");
}
