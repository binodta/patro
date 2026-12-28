/**
 * The hero's sunrise and sunset (.arch/0026). The page is built with
 * Kathmandu's times; a reader who picks another city has it kept in
 * localStorage ("patro-city") and the times worked out here, on the device.
 */
import { DEFAULT_CITY, cityById, sunLine, sunTimes, type Locale } from "@patro/core";

const KEY = "patro-city";
const lang = (document.documentElement.lang === "en" ? "en" : "ne") as Locale;

function chosen(): string {
  try {
    return cityById(localStorage.getItem(KEY)).id;
  } catch {
    return DEFAULT_CITY;
  }
}

/** Writes each [data-sun] line for the chosen city; `force` also when it is Kathmandu (the day changed). */
export function paintSun(force = false): void {
  const id = chosen();
  for (const box of document.querySelectorAll<HTMLElement>("[data-sun]")) {
    const select = box.querySelector<HTMLSelectElement>("select");
    if (select) select.value = id;
    if (!force && id === DEFAULT_CITY) continue;
    const city = cityById(id);
    const line = box.querySelector<HTMLElement>("[data-sun-line]");
    if (line && box.dataset.day) line.textContent = sunLine(sunTimes(box.dataset.day, city.lat, city.lon), lang);
  }
}

/** Keeps a city picked in a hero's menu, and redraws the times for it. */
export function choose(select: HTMLSelectElement): void {
  try {
    if (select.value === DEFAULT_CITY) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, select.value);
  } catch {
    // Kept for this page only: paint from the select itself.
  }
  paintSun(true);
  // Without storage, paintSun read Kathmandu; draw this page's choice anyway.
  if (chosen() !== select.value) {
    const city = cityById(select.value);
    const box = select.closest<HTMLElement>("[data-sun]")!;
    box.querySelector<HTMLElement>("[data-sun-line]")!.textContent = sunLine(sunTimes(box.dataset.day!, city.lat, city.lon), lang);
  }
}

/** Loaded only once a city other than Kathmandu is kept or picked (components/DayHero.astro). */
export function watchCity(): void {
  for (const select of document.querySelectorAll<HTMLSelectElement>("[data-sun] select")) {
    select.addEventListener("change", () => choose(select));
  }
  paintSun();
}
