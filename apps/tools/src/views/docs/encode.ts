/**
 * What /pdf and /compress share, in the browser only: open an image file,
 * draw it at a size (turned, in grey if asked), and save it as the best
 * JPEG under a byte budget, stepping the size down if quality alone
 * cannot get there. Nothing is sent anywhere.
 */
import { bestQuality, fitSize, SIZES, type SizeName } from "../../lib/photo/photo.ts";

export interface Opened {
  name: string;
  bytes: number;
  bitmap: ImageBitmap;
}

export async function open(file: File): Promise<Opened | null> {
  try {
    return { name: file.name, bytes: file.size, bitmap: await createImageBitmap(file, { imageOrientation: "from-image" }) };
  } catch {
    return null; // not an image this browser can read (HEIC outside Safari, a PDF, …)
  }
}

export interface Drawn {
  jpeg: Uint8Array;
  width: number;
  height: number;
}

/** Each try draws this much smaller than the last, up to six times. */
const STEPS = [1, 0.85, 0.7, 0.58, 0.48, 0.4];

/** The pixel size for a step: the size setting, then the step's share. */
export function sizeFor(img: ImageBitmap, turn: number, size: SizeName, step: number): [number, number] {
  const sideways = turn % 180 !== 0;
  const w = sideways ? img.height : img.width;
  const h = sideways ? img.width : img.height;
  const [fw, fh] = fitSize(w, h, SIZES[size].short, SIZES[size].long);
  return [Math.max(1, Math.round(fw * STEPS[step])), Math.max(1, Math.round(fh * STEPS[step]))];
}

function draw(img: ImageBitmap, w: number, h: number, turn: number, gray: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  ctx.fillStyle = "#fff"; // transparency becomes white, as on paper
  ctx.fillRect(0, 0, w, h);
  if (gray) ctx.filter = "grayscale(1)";
  ctx.imageSmoothingQuality = "high";
  ctx.translate(w / 2, h / 2);
  ctx.rotate((turn * Math.PI) / 180);
  const sideways = turn % 180 !== 0;
  const dw = sideways ? h : w;
  const dh = sideways ? w : h;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", q));

/** The image as the best JPEG under `budget` bytes at one step's size, or null. */
export async function encodeAt(img: ImageBitmap, turn: number, gray: boolean, size: SizeName, step: number, budget: number): Promise<Drawn | null> {
  const [w, h] = sizeFor(img, turn, size, step);
  const canvas = draw(img, w, h, turn, gray);
  const q = await bestQuality(async (q) => (await toBlob(canvas, q)).size, budget);
  if (q === null) return null;
  return { jpeg: new Uint8Array(await (await toBlob(canvas, q)).arrayBuffer()), width: w, height: h };
}

/** The image under `budget`, at the largest step that fits. */
export async function encodeUnder(img: ImageBitmap, turn: number, gray: boolean, size: SizeName, budget: number): Promise<Drawn | null> {
  for (let step = 0; step < STEPS.length; step++) {
    const out = await encodeAt(img, turn, gray, size, step, budget);
    if (out) return out;
  }
  return null;
}

export const STEP_COUNT = STEPS.length;

/** "486 KB", "1.2 MB", in the page's digits. */
export function kb(bytes: number, digits: (s: string) => string): string {
  return digits(bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);
}
