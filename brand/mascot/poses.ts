/**
 * The mascot's poses, for the web (Yeti.astro) and the app
 * (apps/mobile/src/components/Yeti.tsx). In pixels of the full-size picture:
 * its size, each eye's opening (cx, cy, rx, ry), and x, which puts the feet in
 * the middle of STAGE. web.py paints the same openings over.
 */
export const STAGE = { w: 800, h: 985 };
/** A pupil's radius, and how far it can look. */
export const PUPIL = 36;
export const REACH = 22;

export type PoseName = "confused" | "point" | "wave" | "celebrate";
type Eye = readonly [cx: number, cy: number, rx: number, ry: number];

export const POSES: Record<PoseName, { w: number; h: number; x: number; eyes: readonly Eye[] }> = {
  confused: { w: 704, h: 948, x: 69, eyes: [[247, 298, 73, 73], [436.5, 274.5, 62.5, 69.5]] },
  point: { w: 738, h: 977, x: 62, eyes: [[226, 302.5, 72, 73.5], [431, 278.5, 64, 71.5]] },
  wave: { w: 702, h: 924, x: 64, eyes: [[191, 285.5, 70, 72.5], [401.5, 244, 69.5, 71]] },
  celebrate: { w: 733, h: 903, x: 14, eyes: [[284.5, 273, 66.5, 67], [471, 252, 61, 65]] },
};
