/**
 * /widgets: a widget's language, colours and (for the countdown) festival
 * change its preview and its code. /widgets?festival=dashain#countdown, the
 * link from a festival's page on the calendar, starts on that festival.
 */
import { embedCode, embedPath, type WidgetKind, type WidgetTheme } from "../../lib/widgets/widgets.ts";

const asked = new URLSearchParams(location.search).get("festival");

for (const card of document.querySelectorAll<HTMLElement>("[data-widget]")) {
  const kind = card.dataset.widget as WidgetKind;
  const year = Number(card.dataset.year);
  const pick = (name: string) => card.querySelector<HTMLSelectElement>(`[data-choose="${name}"]`);
  const frame = card.querySelector<HTMLIFrameElement>("[data-preview]")!;
  const code = card.querySelector<HTMLTextAreaElement>("[data-code]")!;
  const festival = pick("festival");
  if (festival && asked && [...festival.options].some((o) => o.value === asked)) festival.value = asked;
  const update = () => {
    const lang = pick("lang")!.value === "en" ? "en" : "ne";
    const theme = pick("theme")!.value as WidgetTheme;
    const chosen = festival?.value ?? "";
    const src = embedPath(kind, lang, chosen) + (theme === "auto" ? "" : `?theme=${theme}`);
    if (frame.getAttribute("src") !== src) frame.src = src;
    code.value = embedCode(kind, lang, theme, { festival: chosen, year });
  };
  for (const name of ["lang", "theme", "festival"]) pick(name)?.addEventListener("change", update);
  // The browser may bring back a choice made before.
  update();
}
