/**
 * The form editor's arithmetic (.arch/0008), apart from the libraries:
 * what pdf-lib's own fonts can write, and how a box on the screen maps
 * to a placement on the PDF page.
 */

/**
 * Whether pdf-lib's standard fonts (WinAnsi) can write this text. Others,
 * Devanagari included, are drawn by the browser and stamped as an image.
 */
export function winAnsi(text: string): boolean {
  for (const ch of text) {
    const c = ch.codePointAt(0) as number;
    if (c === 9 || c === 10 || c === 13) continue;
    if (c < 32 || c > 255 || (c >= 127 && c < 160)) {
      // WinAnsi also has these few above 255: dashes, quotes, euro, bullet …
      if (!"€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ".includes(ch)) return false;
    }
  }
  return true;
}

export type Point = [number, number];

/**
 * Where to draw a box seen on screen: its bottom-left corner on the page
 * and its turn, from where the screen's bottom-left and bottom-right
 * corners land in PDF space (pdf.js's convertToPdfPoint). This handles
 * pages turned by /Rotate and media boxes that do not start at 0.
 */
export function placementFrom(bottomLeft: Point, bottomRight: Point): { x: number; y: number; angle: number } {
  const angle = (Math.atan2(bottomRight[1] - bottomLeft[1], bottomRight[0] - bottomLeft[0]) * 180) / Math.PI;
  return { x: bottomLeft[0], y: bottomLeft[1], angle: Math.round(angle * 1000) / 1000 };
}

/** A pdf.js rectangle [x1, y1, x2, y2], in either corner order, as left, top, width, height. */
export function box(rect: number[]): [number, number, number, number] {
  const left = Math.min(rect[0], rect[2]);
  const top = Math.min(rect[1], rect[3]);
  return [left, top, Math.abs(rect[2] - rect[0]), Math.abs(rect[3] - rect[1])];
}

/** A scanned signature: near-white pixels become clear, the rest dark ink (RGBA, in place). */
export function inkOnly(pixels: Uint8ClampedArray): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const light = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    // White and paper-grey vanish; ink keeps its colour, fading at the edge.
    const alpha = light >= 200 ? 0 : light <= 140 ? 255 : Math.round(((200 - light) / 60) * 255);
    pixels[i + 3] = Math.min(pixels[i + 3], alpha);
  }
}
