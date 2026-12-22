/**
 * A PDF of JPEG pages, written by hand (.arch/0008): one image per page,
 * stored as it is (DCTDecode), so the PDF is the JPEGs' size plus about
 * 300 bytes a page. No library, no fonts, nothing else in it.
 */

export interface PdfPage {
  /** The JPEG file's bytes. */
  jpeg: Uint8Array;
  /** The image's pixels. */
  width: number;
  height: number;
  /** Grey (1 channel) or colour (3) JPEG. */
  gray?: boolean;
}

/** A4 in points (1/72 inch). */
export const A4: [number, number] = [595.28, 841.89];

/**
 * The page size and where the image sits on it. "a4": the image fitted
 * inside A4 (turned to landscape for a wide image) with a 18 pt margin;
 * "image": a page the image's own size at 96 dpi.
 */
export function placement(w: number, h: number, paper: "a4" | "image") {
  if (paper === "image") {
    const pw = (w * 72) / 96;
    const ph = (h * 72) / 96;
    return { page: [pw, ph] as [number, number], box: [0, 0, pw, ph] as [number, number, number, number] };
  }
  const page: [number, number] = w > h ? [A4[1], A4[0]] : A4;
  const margin = 18;
  const scale = Math.min((page[0] - 2 * margin) / w, (page[1] - 2 * margin) / h);
  const iw = w * scale;
  const ih = h * scale;
  return { page, box: [(page[0] - iw) / 2, (page[1] - ih) / 2, iw, ih] as [number, number, number, number] };
}

const n = (x: number) => String(Number(x.toFixed(2)));

export function buildPdf(pages: PdfPage[], paper: "a4" | "image" = "a4"): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const put = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? enc.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  // Objects: 1 catalog, 2 page tree, then per page: page, image, contents.
  const pageId = (i: number) => 3 + i * 3;
  const object = (id: number, body: () => void) => {
    offsets[id] = length;
    put(`${id} 0 obj\n`);
    body();
    put("\nendobj\n");
  };

  put("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  object(1, () => put("<< /Type /Catalog /Pages 2 0 R >>"));
  object(2, () => put(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] >>`));
  pages.forEach((p, i) => {
    const id = pageId(i);
    const { page, box } = placement(p.width, p.height, paper);
    const content = `q ${n(box[2])} 0 0 ${n(box[3])} ${n(box[0])} ${n(box[1])} cm /Im0 Do Q`;
    object(id, () =>
      put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(page[0])} ${n(page[1])}] /Resources << /XObject << /Im0 ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`),
    );
    object(id + 1, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /${p.gray ? "DeviceGray" : "DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
      put(p.jpeg);
      put("\nendstream");
    });
    object(id + 2, () => put(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  });
  const count = 3 + pages.length * 3;
  const xref = length;
  put(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) put(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** What a PDF adds to its JPEGs, in bytes: to plan each page's share of a limit. */
export const pdfOverhead = (pages: number) => 400 + pages * 450;
