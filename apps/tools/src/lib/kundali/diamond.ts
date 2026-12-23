/**
 * The diamond chart as SVG text: twelve fixed houses, the lagna in the top
 * middle one and the rest anticlockwise, each with its sign's number
 * (1 = Mesh) and the grahas in it.
 */

/** Each house's middle, in a 300-wide square, and how many names fit on a line. */
const HOUSES: [number, number, number][] = [
  [150, 75, 3], [75, 28, 4], [27, 75, 2], [75, 150, 3], [27, 225, 2], [75, 272, 4],
  [150, 225, 3], [225, 272, 4], [273, 225, 2], [225, 150, 3], [273, 75, 2], [225, 28, 4],
];
const LINE = 16;

/** `signs[i]` is the sign of `names[i]`; `label` is read out for the drawing. */
export function diamond(lagnaSign: number, signs: number[], names: string[], number: (n: number) => string, label: string): string {
  const houses = HOUSES.map(([x, y, perLine], house) => {
    const sign = (lagnaSign + house) % 12;
    const here = names.filter((_, i) => signs[i] === sign);
    const lines: string[] = [];
    for (let i = 0; i < here.length; i += perLine) lines.push(here.slice(i, i + perLine).join(" "));
    // The number on top, the names under it, the whole block centred.
    const top = y - (lines.length * LINE) / 2 + 4;
    const text = lines.map((line, i) => `<text class="g" x="${x}" y="${top + (i + 1) * LINE}">${line}</text>`).join("");
    return `<text class="n" x="${x}" y="${top}">${number(sign + 1)}</text>${text}`;
  });
  return `<svg viewBox="-1 -1 302 302" role="img" aria-label="${label}"><path d="M0 0H300V300H0ZM0 0 300 300M300 0 0 300M150 0 300 150 150 300 0 150Z"/>${houses.join("")}</svg>`;
}
