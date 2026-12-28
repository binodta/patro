/**
 * A BS date as a reader types it: "2083/09/15", "२०८३-९-१५", "15 Poush 2083",
 * "पुष १५", "Push 15, 2083". The month may be a number or a name, in Nepali,
 * in English or as people spell it in Roman letters; the year may be left
 * out, and then the given year is used. Whether the day exists is for the
 * calendar's data to say (convertBSInput), not this.
 */

export interface TypedBS {
  year: number;
  month: number;
  day: number;
}

/** Each month's spellings, besides its name in range.json. */
const ALIASES: string[][] = [
  ["baisakh", "baishakh", "vaisakh", "vaishakh", "baisak", "वैशाख", "बैसाख"],
  ["jestha", "jeth", "jeshtha", "jyestha", "jesth", "जेष्ठ", "ज्येष्ठ"],
  ["asar", "asadh", "ashadh", "ashar", "aasar", "असाढ", "आषाढ", "अषाढ"],
  ["shrawan", "saun", "sawan", "shravan", "srawan", "साउन", "श्रावण"],
  ["bhadra", "bhadau", "bhado", "bhadra", "भाद्र", "भाद्रपद"],
  ["ashwin", "asoj", "aswin", "ashoj", "आश्विन", "असोज"],
  ["kartik", "kattik", "karthik", "कात्तिक", "कार्तिक"],
  ["mangsir", "mangshir", "marga", "mansir", "मङ्सिर", "मार्ग", "मंसिर"],
  ["poush", "push", "paush", "pus", "pous", "पौष", "पुस"],
  ["magh", "maagh", "माघ"],
  ["falgun", "phalgun", "fagun", "phagun", "फाल्गुन", "फागुन"],
  ["chaitra", "chait", "chaitr", "चैत्र", "चैत"],
];

const toAscii = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));

/** The month a word names (1-12), or 0. */
export function monthFromWord(word: string, names: string[][] = []): number {
  const w = word.toLowerCase().replace(/[.,]/g, "");
  if (!w) return 0;
  for (let i = 0; i < 12; i++) {
    const all = [...ALIASES[i], ...names.map((n) => (n[i] ?? "").toLowerCase())].filter(Boolean);
    if (all.includes(w)) return i + 1;
  }
  // A clear start of a Roman name: "chai", "sraw".
  if (/^[a-z]{3,}$/.test(w)) {
    const hits = new Set<number>();
    for (let i = 0; i < 12; i++) if (ALIASES[i].some((a) => /^[a-z]/.test(a) && a.startsWith(w))) hits.add(i + 1);
    if (hits.size === 1) return [...hits][0];
  }
  return 0;
}

/**
 * Reads a typed BS date. `names` are range.json's month names (ne and en);
 * `year` is used when none is typed. Null when it cannot tell.
 */
export function parseTypedBS(text: string, names: string[][], year?: number): TypedBS | null {
  const s = toAscii(text.trim())
    .replace(/(वि\.?\s?सं\.?|b\.?\s?s\.?|गते|gate|साल|sal)/gi, " ")
    .replace(/(\d)(st|nd|rd|th)\b/gi, "$1");
  if (!s.trim()) return null;
  const tokens = s.split(/[\s/\-.,।]+/).filter(Boolean);
  const nums: number[] = [];
  let month = 0;
  for (const t of tokens) {
    if (/^\d+$/.test(t)) nums.push(Number(t));
    else {
      const m = monthFromWord(t, names);
      if (!m || month) return null;
      month = m;
    }
  }
  const isYear = (n: number) => n >= 1900 && n <= 2200;
  let y: number | undefined;
  let d: number | undefined;
  if (month) {
    if (nums.length === 2) {
      const yi = nums.findIndex(isYear);
      if (yi < 0) return null;
      y = nums[yi];
      d = nums[1 - yi];
    } else if (nums.length === 1 && !isYear(nums[0])) {
      d = nums[0];
      y = year;
    } else return null;
  } else if (nums.length === 3) {
    if (isYear(nums[0])) [y, month, d] = nums;
    else if (isYear(nums[2])) [d, month, y] = nums; // 15/09/2083
    else return null;
  } else if (nums.length === 2 && !isYear(nums[0]) && !isYear(nums[1])) {
    // "9/15": month and day of the given year.
    [month, d] = nums;
    y = year;
  } else return null;
  if (y === undefined || d === undefined || !isYear(y) || month < 1 || month > 12 || d < 1 || d > 32) return null;
  return { year: y, month, day: d };
}
