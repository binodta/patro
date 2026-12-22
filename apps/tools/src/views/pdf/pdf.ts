/**
 * /pdf: the chosen images as pages (reorder, turn, remove), then one PDF
 * under the limit. The limit less the PDF's own bytes is shared among the
 * pages by their pixel area; if any page cannot fit its share, every page
 * is tried a step smaller.
 */
import { digits } from "../../lib/format.ts";
import { buildPdf, pdfOverhead } from "../../lib/pdf/pdf.ts";
import type { SizeName } from "../../lib/photo/photo.ts";
import { encodeAt, kb, open, sizeFor, STEP_COUNT, type Drawn, type Opened } from "../docs/encode.ts";

const form = document.querySelector<HTMLFormElement>("[data-pdf]");
if (form) {
  form.hidden = false;
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const d = (s: string) => digits(s, lang);
  const words = JSON.parse(document.querySelector("[data-words]")?.textContent ?? "{}");
  const list = form.querySelector("[data-list]") as HTMLOListElement;
  const empty = form.querySelector("[data-empty]") as HTMLElement;
  const make = form.querySelector("[data-make]") as HTMLButtonElement;
  const result = document.querySelector("[data-result]") as HTMLElement;
  const error = result.querySelector("[data-error]") as HTMLElement;
  const info = result.querySelector("[data-info]") as HTMLElement;
  const reduced = result.querySelector("[data-reduced]") as HTMLElement;
  const link = result.querySelector("[data-download]") as HTMLAnchorElement;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement & HTMLSelectElement;

  type Page = Opened & { turn: number; thumb: string };
  const pages: Page[] = [];
  let url = "";

  const button = (label: string, text: string, onClick: () => void, disabled = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    b.title = label;
    b.disabled = disabled;
    b.addEventListener("click", onClick);
    return b;
  };

  const show = () => {
    list.replaceChildren(
      ...pages.map((p, i) => {
        const li = document.createElement("li");
        const img = document.createElement("img");
        img.src = p.thumb;
        img.alt = "";
        img.style.transform = `rotate(${p.turn}deg)`;
        const name = document.createElement("span");
        name.className = "name";
        name.textContent = `${d(String(i + 1))}. ${p.name}`;
        const move = (by: number) => () => {
          pages.splice(i + by, 0, ...pages.splice(i, 1));
          show();
        };
        li.append(
          img,
          name,
          button(words.up, "↑", move(-1), i === 0),
          button(words.down, "↓", move(1), i === pages.length - 1),
          button(words.turn, "⟳", () => {
            p.turn = (p.turn + 90) % 360;
            show();
          }),
          button(words.remove, "✕", () => {
            URL.revokeObjectURL(p.thumb);
            pages.splice(i, 1);
            show();
          }),
        );
        return li;
      }),
    );
    empty.hidden = pages.length > 0;
    make.disabled = pages.length === 0;
  };

  field("files").addEventListener("change", async () => {
    const bad: string[] = [];
    for (const file of field("files").files ?? []) {
      const opened = await open(file);
      if (opened) pages.push({ ...opened, turn: 0, thumb: URL.createObjectURL(file) });
      else bad.push(file.name);
    }
    field("files").value = "";
    result.hidden = bad.length === 0;
    error.hidden = bad.length === 0;
    error.textContent = bad.map((n) => words.unreadable.replace("{}", n)).join(" ");
    info.textContent = "";
    reduced.hidden = link.hidden = true;
    show();
  });

  make.addEventListener("click", async () => {
    make.disabled = true;
    result.hidden = false;
    error.hidden = reduced.hidden = link.hidden = true;
    info.textContent = words.working;
    const limit = Number(field("limit").value) * 1024;
    const size = field("size").value as SizeName;
    const gray = field("gray").checked;
    const avail = limit - pdfOverhead(pages.length);
    let done: { bytes: Uint8Array; drawn: Drawn[]; step: number } | null = null;
    for (let step = 0; step < STEP_COUNT && !done; step++) {
      const areas = pages.map((p) => sizeFor(p.bitmap, p.turn, size, step)).map(([w, h]) => w * h);
      const total = areas.reduce((s, a) => s + a, 0);
      const drawn: Drawn[] = [];
      for (const [i, p] of pages.entries()) {
        const out = await encodeAt(p.bitmap, p.turn, gray, size, step, Math.floor((avail * areas[i]) / total));
        if (!out) break;
        drawn.push(out);
      }
      if (drawn.length < pages.length) continue;
      const bytes = buildPdf(drawn.map((x) => ({ jpeg: x.jpeg, width: x.width, height: x.height })), field("paper").value === "image" ? "image" : "a4");
      if (bytes.length <= limit) done = { bytes, drawn, step };
    }
    make.disabled = false;
    if (!done) {
      info.textContent = "";
      error.hidden = false;
      error.textContent = words.tooBig;
      return;
    }
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob([done.bytes as BlobPart], { type: "application/pdf" }));
    link.href = url;
    link.hidden = false;
    const n = pages.length;
    info.textContent = `${d(words.pages[n === 1 ? 0 : 1].replace(/\d+/, String(n)))}, ${kb(done.bytes.length, d)}`;
    reduced.hidden = done.step === 0;
    reduced.textContent = d(words.reduced.replace("1234", String(done.drawn[0].width)));
  });

  show();
}
