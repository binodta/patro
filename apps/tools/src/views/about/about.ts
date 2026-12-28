/**
 * /about's script (.arch/0022): the install button where the browser offers
 * one (Chrome, Edge, Samsung Internet), the installed app's own line, and
 * "save for offline", which hands the service worker (pwa/sw.js) the pages
 * to keep and shows its progress. Nothing leaves the device but requests
 * for 400bc.com's own pages.
 */

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<unknown>;
}

const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const installed = document.querySelector<HTMLElement>("[data-installed]")!;
const how = document.querySelector<HTMLElement>("[data-how]")!;
const installButton = document.querySelector<HTMLButtonElement>("[data-install-button]")!;

if (standalone) {
  installed.hidden = false;
  how.hidden = true;
} else {
  let offer: InstallPrompt | undefined;
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event as InstallPrompt;
    installButton.hidden = false;
  });
  installButton.addEventListener("click", async () => {
    if (!offer) return;
    await offer.prompt();
    await offer.userChoice;
    offer = undefined;
    installButton.hidden = true;
  });
  addEventListener("appinstalled", () => {
    installButton.hidden = true;
  });
}

const saveButton = document.querySelector<HTMLButtonElement>("[data-save]")!;
const progress = document.querySelector<HTMLElement>("[data-save-status]")!;

// Shown only when a service worker runs this page, so the button can work.
navigator.serviceWorker?.getRegistration().then((registration) => {
  if (!registration?.active) return;
  saveButton.hidden = false;
  saveButton.addEventListener("click", () => {
    const urls = JSON.parse(saveButton.dataset.save as string) as string[];
    // Ask the browser not to clear the saved pages when space runs low.
    void navigator.storage?.persist?.();
    saveButton.disabled = true;
    progress.textContent = `${saveButton.dataset.saving} 0/${urls.length}`;
    const channel = new MessageChannel();
    channel.port1.onmessage = ({ data }: MessageEvent<{ done: number; failed: number; total: number }>) => {
      if (data.done < data.total) {
        progress.textContent = `${saveButton.dataset.saving} ${data.done}/${data.total}`;
        return;
      }
      progress.textContent = data.failed ? `${data.failed} ${saveButton.dataset.failed}` : (saveButton.dataset.saved as string);
      saveButton.disabled = false;
    };
    registration.active!.postMessage({ type: "save", urls }, [channel.port2]);
  });
});
