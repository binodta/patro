/** /widgets: a widget's language and colours change its preview and its code. */
import { embedCode, embedPath, type WidgetKind, type WidgetTheme } from "../../lib/widgets/widgets.ts";

for (const card of document.querySelectorAll<HTMLElement>("[data-widget]")) {
  const kind = card.dataset.widget as WidgetKind;
  const pick = (name: string) => card.querySelector<HTMLSelectElement>(`[data-choose="${name}"]`)!;
  const frame = card.querySelector<HTMLIFrameElement>("[data-preview]")!;
  const code = card.querySelector<HTMLTextAreaElement>("[data-code]")!;
  const update = () => {
    const lang = pick("lang").value === "en" ? "en" : "ne";
    const theme = pick("theme").value as WidgetTheme;
    const src = embedPath(kind, lang) + (theme === "auto" ? "" : `?theme=${theme}`);
    if (frame.getAttribute("src") !== src) frame.src = src;
    code.value = embedCode(kind, lang, theme);
  };
  for (const name of ["lang", "theme"]) pick(name).addEventListener("change", update);
  // The browser may bring back a choice made before.
  update();
}
