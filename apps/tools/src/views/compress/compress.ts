/** /compress: each chosen image as the best JPEG under the limit, and all of them as one ZIP. */
import { digits } from "../../lib/format.ts";
import { buildZip } from "../../lib/pdf/zip.ts";
import type { SizeName } from "../../lib/photo/photo.ts";
import { encodeUnder, kb, open } from "../docs/encode.ts";

const form = document.querySelector<HTMLFormElement>("[data-compress]");
if (form) {
  form.hidden = false;
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const d = (s: string) => digits(s, lang);
  const words = JSON.parse(document.querySelector("[data-words]")?.textContent ?? "{}");
  const make = form.querySelector("[data-make]") as HTMLButtonElement;
  const result = document.querySelector("[data-result]") as HTMLElement;
  const list = result.querySelector("[data-list]") as HTMLUListElement;
  const zip = result.querySelector("[data-zip]") as HTMLAnchorElement;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement & HTMLSelectElement;
  let urls: string[] = [];

  const jpgName = (name: string, taken: Set<string>) => {
    const base = name.replace(/\.[^.]+$/, "") || "image";
    let out = `${base}.jpg`;
    for (let i = 2; taken.has(out); i++) out = `${base}-${i}.jpg`;
    taken.add(out);
    return out;
  };

  field("files").addEventListener("change", () => {
    make.disabled = !field("files").files?.length;
  });

  make.addEventListener("click", async () => {
    const files = [...(field("files").files ?? [])];
    if (!files.length) return;
    make.disabled = true;
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    result.hidden = false;
    zip.hidden = true;
    list.replaceChildren();
    const limit = Number(field("limit").value) * 1024;
    const size = field("size").value as SizeName;
    const gray = field("gray").checked;
    const done: { name: string; data: Uint8Array }[] = [];
    const taken = new Set<string>();
    for (const file of files) {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = file.name;
      const info = document.createElement("span");
      info.className = "size";
      info.textContent = words.working;
      li.append(name, info);
      list.append(li);
      const opened = await open(file);
      if (!opened) {
        info.textContent = words.unreadable;
        continue;
      }
      const out = await encodeUnder(opened.bitmap, 0, gray, size, limit);
      opened.bitmap.close();
      if (!out) {
        info.textContent = words.tooBig;
        continue;
      }
      const outName = jpgName(file.name, taken);
      done.push({ name: outName, data: out.jpeg });
      info.textContent = `${kb(out.jpeg.length, d)} (${words.from} ${kb(file.size, d)}), ${d(`${out.width} × ${out.height}`)}`;
      const url = URL.createObjectURL(new Blob([out.jpeg as BlobPart], { type: "image/jpeg" }));
      urls.push(url);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      a.textContent = words.download;
      li.append(a);
    }
    if (done.length > 1) {
      const url = URL.createObjectURL(new Blob([buildZip(done) as BlobPart], { type: "application/zip" }));
      urls.push(url);
      zip.href = url;
      zip.hidden = false;
    }
    make.disabled = false;
  });
}
