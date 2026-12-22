/**
 * Copy buttons: <button data-copy="id"> copies the value or text of the
 * element with that id, and says so for two seconds. Hidden until this
 * runs, since without a script they cannot work.
 */
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  const label = button.textContent ?? "";
  button.hidden = false;
  button.addEventListener("click", async () => {
    const from = document.getElementById(button.dataset.copy ?? "");
    const text = from instanceof HTMLTextAreaElement || from instanceof HTMLInputElement ? from.value : (from?.textContent ?? "");
    try {
      await navigator.clipboard.writeText(text.trim());
      button.textContent = button.dataset.copied ?? "✓";
      setTimeout(() => (button.textContent = label), 2000);
    } catch {
      // No clipboard (an old browser, or an insecure page): leave the text to select by hand.
    }
  });
}
