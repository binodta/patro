/**
 * The form filler (.arch/0008), loaded only when a PDF is chosen. pdf.js
 * draws each page and lists its form fields, which get real inputs laid
 * over them; text, ticks, dates and signatures can be placed anywhere.
 * pdf-lib then writes into the original file: Latin values through the
 * PDF's own fields, everything else (Devanagari, ticks, signatures) drawn
 * by the browser and stamped on the page as an image. Nothing is sent.
 */
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { degrees, PDFCheckBox, PDFDocument, PDFDropdown, PDFName, PDFOptionList, PDFRadioGroup, PDFRef, PDFTextField } from "pdf-lib";
import { digits } from "../../lib/format.ts";
import { box, inkOnly, placementFrom, winAnsi } from "../../lib/pdf/form.ts";
import type { Locale } from "../../lib/site.ts";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type Words = Record<string, string> & { fields: [string, string] };
type Rect = [number, number, number, number]; // left, top, width, height, in the page's points as seen
type Mode = "text" | "tick" | "date" | "sign";

interface Page {
  viewport: pdfjs.PageViewport; // scale 1, as seen (turned pages included)
  el: HTMLElement;
}
interface FieldBox {
  page: number;
  rect: Rect;
  name: string;
  kind: "text" | "check" | "radio" | "choice";
  pt: number;
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
}
interface Item {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  pt: number;
  sign?: HTMLCanvasElement;
  input?: HTMLInputElement;
  el: HTMLElement;
}

const FONT = "system-ui, sans-serif";
const PX_PER_PT = 4; // stamped text and signatures: 288 dpi

/** The text as a transparent PNG-ready canvas, at `pt` points. */
function textCanvas(text: string, pt: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const font = `${pt * PX_PER_PT}px ${FONT}`;
  ctx.font = font;
  canvas.width = Math.max(1, Math.ceil(ctx.measureText(text).width) + 2);
  canvas.height = Math.ceil(pt * PX_PER_PT * 1.25);
  ctx.font = font;
  ctx.fillStyle = "#000";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 1, canvas.height / 2);
  return canvas;
}

const measure = (() => {
  const ctx = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
  return (text: string, pt: number) => {
    ctx.font = `${pt}px ${FONT}`;
    return ctx.measureText(text).width;
  };
})();

const pngBytes = (canvas: HTMLCanvasElement) =>
  new Promise<Uint8Array>((resolve, reject) =>
    canvas.toBlob(async (b) => (b ? resolve(new Uint8Array(await b.arrayBuffer())) : reject(new Error("png"))), "image/png"),
  );

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const pct = (el: HTMLElement, r: Rect, vp: pdfjs.PageViewport) => {
  el.style.left = `${(r[0] / vp.width) * 100}%`;
  el.style.top = `${(r[1] / vp.height) * 100}%`;
  el.style.width = `${(r[2] / vp.width) * 100}%`;
  el.style.height = `${(r[3] / vp.height) * 100}%`;
};

export async function openEditor(file: File, root: HTMLElement, status: HTMLElement, words: Words, lang: Locale) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let doc: pdfjs.PDFDocumentProxy;
  try {
    doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  } catch (e) {
    console.error(e);
    status.textContent = (e as Error)?.name === "PasswordException" ? words.locked : words.unreadable;
    root.replaceChildren();
    return;
  }

  const pages: Page[] = [];
  const fields: FieldBox[] = [];
  const items: Item[] = [];
  let mode: Mode = "text";
  let signature: HTMLCanvasElement | null = null;

  // The toolbar: what a tap adds, and saving.
  const tools = document.createElement("div");
  tools.className = "tools";
  const modeButtons = new Map<Mode, HTMLButtonElement>();
  const setMode = (m: Mode) => {
    mode = m;
    modeButtons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === m)));
  };
  for (const m of ["text", "tick", "date"] as const) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = words[m];
    b.addEventListener("click", () => setMode(m));
    modeButtons.set(m, b);
    tools.append(b);
  }
  const signPick = document.createElement("label");
  signPick.className = "pick";
  signPick.setAttribute("aria-pressed", "false");
  const signInput = document.createElement("input");
  signInput.type = "file";
  signInput.accept = "image/*";
  signPick.append(words.sign, signInput);
  modeButtons.set("sign", signPick as unknown as HTMLButtonElement);
  signInput.addEventListener("change", async () => {
    const f = signInput.files?.[0];
    if (!f) return;
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
      const scale = Math.min(1, 900 / bmp.width);
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      const ctx = c.getContext("2d") as CanvasRenderingContext2D;
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const px = ctx.getImageData(0, 0, c.width, c.height);
      inkOnly(px.data);
      ctx.putImageData(px, 0, 0);
      signature = c;
      setMode("sign");
      status.textContent = words.tap;
    } catch {
      status.textContent = words.unreadable;
    }
    signInput.value = "";
  });
  tools.append(signPick);
  const save = document.createElement("button");
  save.type = "button";
  save.className = "save";
  save.textContent = words.save;
  tools.append(save);
  setMode("text");

  root.replaceChildren(tools);
  const resize = new ResizeObserver((entries) => {
    for (const e of entries) {
      const page = pages.find((p) => p.el === e.target);
      if (page) page.el.style.setProperty("--k", String(e.contentRect.width / page.viewport.width));
    }
  });

  // Pages, with an input over each of the PDF's own fields.
  for (let i = 0; i < doc.numPages; i++) {
    const page = await doc.getPage(i + 1);
    const viewport = page.getViewport({ scale: 1 });
    const el = document.createElement("div");
    el.className = "sheet";
    el.style.aspectRatio = `${viewport.width} / ${viewport.height}`;
    const canvas = document.createElement("canvas");
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = `${words.page} ${digits(String(i + 1), lang)}`;
    el.append(canvas, num);
    root.append(el);
    pages.push({ viewport, el });
    resize.observe(el);
    el.style.setProperty("--k", String(el.clientWidth / viewport.width));

    const scale = Math.min(3, ((el.clientWidth || 800) * (window.devicePixelRatio || 1)) / viewport.width);
    const shown = page.getViewport({ scale });
    canvas.width = Math.floor(shown.width);
    canvas.height = Math.floor(shown.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d") as CanvasRenderingContext2D, viewport: shown, annotationMode: pdfjs.AnnotationMode.ENABLE_FORMS,
      // Checkboxes and radio buttons go to their own canvases (unused here)
      // instead of onto the page, where the inputs above stand in for them.
      annotationCanvasMap: new Map(),
    }).promise;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const annotations: any[] = await page.getAnnotations({ intent: "display" });
    for (const a of annotations) {
      if (a.subtype !== "Widget" || !a.fieldName || a.readOnly || a.hidden || a.pushButton) continue;
      const rect = box([...viewport.convertToViewportPoint(a.rect[0], a.rect[1]), ...viewport.convertToViewportPoint(a.rect[2], a.rect[3])]) as Rect;
      const pt = a.textSize || Math.max(6, Math.min(12, rect[3] * 0.65));
      let input: FieldBox["el"];
      let kind: FieldBox["kind"];
      if (a.fieldType === "Tx") {
        input = a.multiLine ? document.createElement("textarea") : document.createElement("input");
        input.value = typeof a.fieldValue === "string" ? a.fieldValue : "";
        if (a.maxLen) (input as HTMLInputElement).maxLength = a.maxLen;
        kind = "text";
      } else if (a.fieldType === "Btn") {
        const b = document.createElement("input");
        b.type = a.radioButton ? "radio" : "checkbox";
        b.name = `f-${a.fieldName}`;
        b.value = a.radioButton ? a.buttonValue : a.exportValue;
        b.checked = a.radioButton ? a.fieldValue === a.buttonValue : !!a.fieldValue && a.fieldValue !== "Off";
        input = b;
        kind = a.radioButton ? "radio" : "check";
      } else if (a.fieldType === "Ch") {
        const s = document.createElement("select");
        s.append(new Option("", ""));
        for (const o of a.options ?? []) s.append(new Option(o.displayValue, o.exportValue));
        s.value = Array.isArray(a.fieldValue) ? (a.fieldValue[0] ?? "") : (a.fieldValue ?? "");
        input = s;
        kind = "choice";
      } else continue;
      input.className = "field-box";
      input.setAttribute("aria-label", a.alternativeText || a.fieldName);
      input.style.setProperty("--pt", String(pt));
      pct(input, rect, viewport);
      // One field can show in several places: keep them in step.
      input.addEventListener("input", () => {
        for (const f of fields) if (f.name === a.fieldName && f.el !== input && f.kind === "text") f.el.value = input.value;
      });
      el.append(input);
      fields.push({ page: i, rect, name: a.fieldName, kind, pt, el: input });
    }

    // A tap on the page (not on a box or an item) adds the chosen thing there.
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      const k = viewport.width / r.width;
      addItem(i, (e.clientX - r.left) * k, (e.clientY - r.top) * k);
    });
  }
  const names = new Set(fields.map((f) => f.name)).size;
  status.textContent = names ? digits(words.fields[names === 1 ? 0 : 1].replace(/\d+/, String(names)), lang) : words.noFields;

  function place(item: Item) {
    pct(item.el, [item.x, item.y, item.w, item.h], pages[item.page].viewport);
    item.el.style.setProperty("--pt", String(item.pt));
  }

  function fitText(item: Item) {
    const text = item.input?.value || item.input?.placeholder || "";
    item.w = Math.max(item.pt, measure(text, item.pt) + 2);
    item.h = item.pt * 1.25;
    place(item);
  }

  function addItem(page: number, x: number, y: number) {
    if (mode === "sign" && !signature) return;
    const el = document.createElement("div");
    el.className = "item";
    const item: Item = { page, x, y, w: 0, h: 0, pt: 11, el };
    if (mode === "sign" && signature) {
      item.sign = signature;
      item.w = 120;
      item.h = (120 * signature.height) / signature.width;
      const img = document.createElement("img");
      img.src = signature.toDataURL();
      img.alt = words.sign;
      el.append(img);
      el.tabIndex = 0;
    } else {
      const input = document.createElement("input");
      input.value = mode === "tick" ? "✓" : mode === "date" ? today() : "";
      input.placeholder = words.typeHere;
      input.addEventListener("input", () => fitText(item));
      item.input = input;
      if (mode === "tick") item.pt = 16;
      el.append(input);
    }
    // Centre a tick or signature on the tap; text starts at it.
    const bar = document.createElement("div");
    bar.className = "bar";
    const btn = (label: string, text: string, fn: () => void) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.setAttribute("aria-label", label);
      b.title = label;
      b.addEventListener("pointerdown", (e) => e.stopPropagation());
      b.addEventListener("click", fn);
      bar.append(b);
    };
    const grow = (by: number) => () => {
      if (item.sign) {
        const cx = item.x + item.w / 2;
        item.w = Math.max(30, Math.min(400, item.w * by));
        item.h = (item.w * item.sign.height) / item.sign.width;
        item.x = cx - item.w / 2;
        place(item);
      } else {
        item.pt = Math.max(6, Math.min(48, Math.round(item.pt * by)));
        fitText(item);
      }
    };
    btn(words.smaller, "−", grow(0.85));
    btn(words.larger, "+", grow(1.18));
    btn(words.remove, "✕", () => {
      el.remove();
      items.splice(items.indexOf(item), 1);
    });
    el.append(bar);
    items.push(item);
    pages[page].el.append(el);
    if (item.input) fitText(item);
    if (item.sign || mode === "tick") {
      item.x -= item.w / 2;
      item.y -= item.h / 2;
    } else item.y -= item.h / 2;
    place(item);
    drag(item);
    (item.input ?? el).focus();
  }

  function drag(item: Item) {
    let start: [number, number, number, number] | null = null;
    item.el.addEventListener("pointerdown", (e) => {
      if (e.target === item.input && document.activeElement === item.input) return; // a tap in the text places the caret
      const r = pages[item.page].el.getBoundingClientRect();
      start = [e.clientX, e.clientY, item.x, item.y];
      item.el.setPointerCapture(e.pointerId);
      item.el.classList.add("active");
      const k = pages[item.page].viewport.width / r.width;
      const move = (m: PointerEvent) => {
        if (!start) return;
        item.x = start[2] + (m.clientX - start[0]) * k;
        item.y = start[3] + (m.clientY - start[1]) * k;
        place(item);
      };
      const up = (u: PointerEvent) => {
        const moved = start && Math.hypot(u.clientX - start[0], u.clientY - start[1]) > 4;
        start = null;
        item.el.removeEventListener("pointermove", move);
        item.el.classList.remove("active");
        if (!moved) (item.input ?? item.el).focus();
      };
      item.el.addEventListener("pointermove", move);
      item.el.addEventListener("pointerup", up, { once: true });
      item.el.addEventListener("pointercancel", up, { once: true });
      e.preventDefault();
    });
  }

  save.addEventListener("click", async () => {
    save.disabled = true;
    const label = save.textContent;
    save.textContent = words.saving;
    try {
      const out = await PDFDocument.load(bytes);
      const pdfPages = out.getPages();
      const stamp = async (page: number, r: Rect, canvas: HTMLCanvasElement) => {
        const vp = pages[page].viewport;
        const bl = vp.convertToPdfPoint(r[0], r[1] + r[3]) as [number, number];
        const br = vp.convertToPdfPoint(r[0] + r[2], r[1] + r[3]) as [number, number];
        const at = placementFrom(bl, br);
        const png = await out.embedPng(await pngBytes(canvas));
        pdfPages[page].drawImage(png, { x: at.x, y: at.y, width: r[2], height: r[3], rotate: degrees(at.angle) });
      };

      const form = out.getForm();
      // Text the PDF's fonts cannot write is stamped on the page, which a
      // field's own box would cover: then the form is flattened first.
      const later: { page: number; rect: Rect; value: string; pt: number }[] = [];
      const done = new Set<string>();
      for (const f of fields) {
        let field;
        try {
          field = form.getField(f.name);
        } catch {
          continue;
        }
        if (f.kind === "text" && field instanceof PDFTextField) {
          const value = f.el.value;
          if (winAnsi(value)) {
            if (!done.has(f.name)) field.setText(value || undefined);
          } else {
            if (!done.has(f.name)) field.setText(undefined);
            later.push({ page: f.page, rect: f.rect, value, pt: f.pt });
          }
        } else if (f.kind === "check" && field instanceof PDFCheckBox) {
          (f.el as HTMLInputElement).checked ? field.check() : field.uncheck();
        } else if (f.kind === "radio" && field instanceof PDFRadioGroup) {
          const input = f.el as HTMLInputElement;
          if (input.checked && field.getOptions().includes(input.value)) field.select(input.value);
        } else if (f.kind === "choice" && (field instanceof PDFDropdown || field instanceof PDFOptionList)) {
          const v = f.el.value;
          if (v && field.getOptions().includes(v)) field.select(v);
          else if (!v) field.clear();
        }
        done.add(f.name);
      }
      if (later.length) {
        form.flatten();
        // pdf-lib deletes the fields' boxes but leaves pages pointing at them.
        for (const pg of pdfPages) {
          const annots = pg.node.Annots();
          if (!annots) continue;
          for (let i = annots.size() - 1; i >= 0; i--) {
            const ref = annots.get(i);
            if (ref instanceof PDFRef && !out.context.lookup(ref)) annots.remove(i);
          }
          if (annots.size() === 0) pg.node.delete(PDFName.of("Annots"));
        }
        for (const l of later) {
          // Drawn into the box: as large as fits its height and width.
          const c = textCanvas(l.value, Math.min(l.pt, (l.rect[3] / 1.25) * 0.95));
          let w = c.width / PX_PER_PT;
          let h = c.height / PX_PER_PT;
          if (w > l.rect[2] - 2) {
            h *= (l.rect[2] - 2) / w;
            w = l.rect[2] - 2;
          }
          await stamp(l.page, [l.rect[0] + 1, l.rect[1] + (l.rect[3] - h) / 2, w, h], c);
        }
      }
      for (const item of items) {
        const text = item.input?.value.trim();
        if (item.input && !text) continue;
        const canvas = item.sign ?? textCanvas(text as string, item.pt);
        await stamp(item.page, [item.x, item.y, item.w, item.h], canvas);
      }
      const saved = await out.save();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([saved as BlobPart], { type: "application/pdf" }));
      a.download = file.name.replace(/\.pdf$/i, "") + "-filled.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch (e) {
      console.error(e);
      status.textContent = /encrypt/i.test(String(e)) ? words.locked : words.failed;
    }
    save.textContent = label;
    save.disabled = false;
  });
}
