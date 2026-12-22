/**
 * The arithmetic of the photo resizer (.arch/0008): which part of a photo
 * fills the target size, and the best JPEG quality under a size limit. The
 * photo itself never leaves the browser.
 */

export interface Preset {
  id: string;
  ne: string;
  en: string;
  width: number;
  height: number;
  /** The largest file the form takes, in KB (1 KB = 1024 bytes). */
  maxKb: number;
}

/**
 * Common sizes. Forms change their rules, so each is only a starting point;
 * the page says to follow the form's own instructions.
 */
export const PRESETS: Preset[] = [
  { id: "psc", ne: "लोक सेवा अनलाइन फारम (३५०×३५०, २०० KB)", en: "Lok Sewa online form (350×350, 200 KB)", width: 350, height: 350, maxKb: 200 },
  { id: "pp", ne: "पासपोर्ट साइज ३५×४५ मि.मि. (४१३×५३१, ३०० KB)", en: "Passport size 35×45 mm (413×531, 300 KB)", width: 413, height: 531, maxKb: 300 },
  { id: "sign", ne: "हस्ताक्षर (३००×१२०, ५० KB)", en: "Signature (300×120, 50 KB)", width: 300, height: 120, maxKb: 50 },
  { id: "custom", ne: "आफ्नै नाप", en: "Your own size", width: 600, height: 600, maxKb: 500 },
];

/** The centred part of a src photo with the target's shape: [x, y, w, h]. */
export function coverCrop(srcW: number, srcH: number, outW: number, outH: number): [number, number, number, number] {
  const scale = Math.min(srcW / outW, srcH / outH);
  const w = outW * scale;
  const h = outH * scale;
  return [(srcW - w) / 2, (srcH - h) / 2, w, h];
}

/**
 * The highest JPEG quality (0.3 to 0.95, in steps of about 0.02) whose file
 * fits in maxBytes, by halving. encode(q) returns the file's size. Null if
 * even the lowest is too big.
 */
export async function bestQuality(encode: (q: number) => Promise<number>, maxBytes: number): Promise<number | null> {
  let lo = 0.3;
  let hi = 0.95;
  if ((await encode(hi)) <= maxBytes) return hi;
  if ((await encode(lo)) > maxBytes) return null;
  while (hi - lo > 0.02) {
    const mid = (lo + hi) / 2;
    if ((await encode(mid)) <= maxBytes) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Output sizes for documents: the shorter side, and a cap on the longer. */
export const SIZES = {
  "1080": { short: 1080, long: 1920 },
  "720": { short: 720, long: 1280 },
  original: { short: Infinity, long: Infinity },
} as const;
export type SizeName = keyof typeof SIZES;

/**
 * The pixel size to save an image at: its own shape, the shorter side at
 * most `short` and the longer at most `long` (1080p: 1080 and 1920), never
 * larger than it was.
 */
export function fitSize(w: number, h: number, short: number, long: number): [number, number] {
  const scale = Math.min(1, short / Math.min(w, h), long / Math.max(w, h));
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
}
