/**
 * /photo: draws the chosen photo, cropped to the target's shape, onto a
 * canvas of the target size, and saves it as the best JPEG under the KB
 * limit. Nothing is sent anywhere.
 */
import { digits } from "../../lib/format.ts";
import { bestQuality, coverCrop } from "../../lib/photo/photo.ts";

const form = document.querySelector<HTMLFormElement>("[data-photo]");
const result = document.querySelector<HTMLElement>("[data-photo-result]");
if (form && result) {
  form.hidden = false;
  const lang = form.dataset.lang === "en" ? "en" : "ne";
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const preset = form.elements.namedItem("preset") as HTMLSelectElement;
  const preview = result.querySelector("[data-preview]") as HTMLImageElement;
  const info = result.querySelector("[data-info]") as HTMLElement;
  const link = result.querySelector("[data-download]") as HTMLAnchorElement;
  const error = result.querySelector("[data-error]") as HTMLElement;
  let image: ImageBitmap | null = null;
  let url = "";
  let run = 0;

  const toBlob = (canvas: HTMLCanvasElement, q: number) =>
    new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", q));

  const render = async () => {
    if (!image) return;
    const mine = ++run;
    const w = Math.max(16, Math.min(4000, Math.round(Number(field("width").value))));
    const h = Math.max(16, Math.min(4000, Math.round(Number(field("height").value))));
    const maxBytes = Math.max(5, Number(field("maxKb").value)) * 1024;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    ctx.fillStyle = "#fff"; // a transparent PNG gets a white ground, as forms expect
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    const [sx, sy, sw, sh] = coverCrop(image.width, image.height, w, h);
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
    const q = await bestQuality(async (q) => (await toBlob(canvas, q)).size, maxBytes);
    if (mine !== run) return; // a newer setting took over
    result.hidden = false;
    error.hidden = q !== null;
    error.textContent = q === null ? (form.dataset.tooBig ?? "") : "";
    link.hidden = preview.hidden = info.hidden = q === null;
    if (q === null) return;
    const blob = await toBlob(canvas, q);
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    preview.src = link.href = url;
    link.download = `photo-${w}x${h}.jpg`;
    info.textContent = digits(`${w} × ${h} px, ${(blob.size / 1024).toFixed(1)} KB`, lang);
  };

  preset.addEventListener("change", () => {
    const o = preset.selectedOptions[0];
    field("width").value = o.dataset.w ?? "";
    field("height").value = o.dataset.h ?? "";
    field("maxKb").value = o.dataset.kb ?? "";
    void render();
  });
  for (const n of ["width", "height", "maxKb"]) field(n).addEventListener("change", () => void render());
  field("file").addEventListener("change", async () => {
    const file = field("file").files?.[0];
    if (!file) return;
    try {
      image = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      image = null;
      result.hidden = false;
      error.hidden = false;
      error.textContent = form.dataset.unreadable ?? "";
      link.hidden = preview.hidden = info.hidden = true;
      return;
    }
    void render();
  });
}
