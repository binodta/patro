/**
 * The day as an icon for the system's bar: a leaf of the calendar, its number
 * red on a day off. The bar may be light or dark, so the leaf keeps its own
 * paper.
 */
export const ICON = 64;

/** RGBA, ICON by ICON. */
export async function barIcon(text: string, red: boolean): Promise<number[]> {
  const font = (size: number) => `${size}px "Patro Display", serif`;
  await document.fonts.load(font(100), text);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ICON;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fafaf8";
  c.beginPath();
  c.roundRect(1, 1, ICON - 2, ICON - 2, 14);
  c.fill();
  // As large as fits, measured by its ink: ८ and १० fill the leaf alike.
  c.font = font(100);
  let m = c.measureText(text);
  const ink = (n: TextMetrics) => ({ w: n.actualBoundingBoxLeft + n.actualBoundingBoxRight, h: n.actualBoundingBoxAscent + n.actualBoundingBoxDescent });
  const scale = Math.min(52 / ink(m).w, 48 / ink(m).h);
  c.font = font(100 * scale);
  m = c.measureText(text);
  c.fillStyle = red ? "#d0201a" : "#22223b";
  c.fillText(text, (ICON - ink(m).w) / 2 + m.actualBoundingBoxLeft, (ICON - ink(m).h) / 2 + m.actualBoundingBoxAscent);
  return Array.from(c.getImageData(0, 0, ICON, ICON).data);
}
