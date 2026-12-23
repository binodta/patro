/**
 * The home page's two moving parts: today's date, put right when a saved copy
 * of the page is from another day, and the search over the tools.
 */
import { formatADDate, monthInfo, nepalDay, nextNepalMidnight, numeral, toBS, weekdayName, weekdayOf, type Locale, type RangeFile } from "@patro/core";

const near = document.querySelector<HTMLElement>("#near")!;
const range = JSON.parse(near.textContent!) as RangeFile;
const lang = near.dataset.lang as Locale;

function showToday() {
  const ad = nepalDay(Date.now());
  const bs = toBS(range, ad);
  const month = bs && monthInfo(range, bs.year, bs.month);
  const card = document.querySelector<HTMLElement>(".today")!;
  // A copy older than the months it holds shows no date, never a wrong one.
  card.hidden = !month;
  if (!month) return;
  const set = (name: string, text: string) => (card.querySelector(`[data-today="${name}"]`)!.textContent = text);
  set("day", numeral(bs.day, lang));
  set("month", lang === "en" ? month.nameEn : month.nameNe);
  set("year", numeral(bs.year, lang));
  set("weekday", weekdayName(weekdayOf(ad), lang));
  set("ad", formatADDate(ad, lang));
  card.querySelector<HTMLElement>('[data-today="provisional"]')!.hidden = !month.provisional;
}
showToday();
// Also when the tab comes back, and at Nepal's midnight while it stays open.
document.addEventListener("visibilitychange", () => document.hidden || showToday());
const atMidnight = () =>
  setTimeout(() => {
    showToday();
    atMidnight();
  }, nextNepalMidnight(Date.now()) - Date.now() + 1000);
atMidnight();

const input = document.querySelector<HTMLInputElement>("#find")!;
const none = document.querySelector(".none")!;
function search() {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  let found = 0;
  for (const card of document.querySelectorAll<HTMLElement>("[data-card]")) {
    let here = 0;
    for (const row of card.querySelectorAll<HTMLElement>("[data-find]")) {
      row.hidden = !words.every((word) => row.dataset.find!.includes(word));
      if (!row.hidden) here++;
    }
    card.hidden = here === 0;
    found += here;
  }
  document.documentElement.toggleAttribute("data-searching", words.length > 0);
  none.textContent = found ? "" : near.dataset.none!;
}
input.addEventListener("input", search);
document.querySelector<HTMLElement>(".find")!.hidden = false;
// The browser may bring back what was typed before.
if (input.value) search();
