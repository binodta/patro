/**
 * /pdf-form: shows the file picker, and loads the editor (pdf.js and
 * pdf-lib, the page's only libraries) when a PDF is first chosen, so the
 * page itself stays small.
 */
const form = document.querySelector<HTMLFormElement>("[data-pdf-form]");
if (form) {
  form.hidden = false;
  const input = form.elements.namedItem("file") as HTMLInputElement;
  const status = document.querySelector("[data-status]") as HTMLElement;
  const words = JSON.parse(document.querySelector("[data-words]")?.textContent ?? "{}");
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    status.textContent = words.loading;
    const { openEditor } = await import("./editor.ts");
    await openEditor(file, document.querySelector("[data-editor]") as HTMLElement, status, words, form.dataset.lang === "en" ? "en" : "ne");
  });
}
