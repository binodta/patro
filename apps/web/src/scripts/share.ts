/**
 * The share row's "Copy link" button (components/ShareLinks.astro). It is
 * shown only where the clipboard can be written, and says "Copied" for two
 * seconds after a copy.
 */
for (const root of document.querySelectorAll<HTMLElement>("[data-share]")) {
  const button = root.querySelector<HTMLButtonElement>("[data-copy]");
  if (!button || !navigator.clipboard) continue;
  const label = button.textContent ?? "";
  button.hidden = false;
  button.addEventListener("click", () => {
    void navigator.clipboard.writeText(root.dataset.url ?? location.href).then(() => {
      button.textContent = button.dataset.done ?? label;
      setTimeout(() => (button.textContent = label), 2000);
    });
  });
}
