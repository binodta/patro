/**
 * The reader's own events on the month grid (.arch/0024): a mark on each of
 * their days, and a list under the grid, from what /ics keeps in this
 * device's localStorage. MonthGrid loads this only when there are some, so
 * a reader with none fetches none of it. Nothing is sent anywhere.
 */
import { eventsByDay, MY_EVENTS_KEY, readMyEvents, type MyEvent } from "@patro/core";

const en = document.documentElement.lang === "en";
const t = en
  ? { mine: "Your events", yours: "Your event", manage: "Change or add events" }
  : { mine: "तपाईंका कार्यक्रम", yours: "तपाईंको कार्यक्रम", manage: "कार्यक्रम थप्नुहोस् वा बदल्नुहोस्" };
const dig = (s: string) => (en ? s : s.replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]));

const CSS = `
.cell.mine{box-shadow:inset 0 -3px 0 var(--ink)}
.cell.mine.today{box-shadow:inset 0 0 0 2px var(--ink),inset 0 -5px 0 var(--ink)}
.mine-title{grid-column:1/-1;font-size:.7rem;line-height:1.3;font-weight:600;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1}
.mine-list{margin:1rem 0 0;padding:.9rem 1rem;border:1px solid var(--rule);border-radius:10px}
.mine-list h2{margin:0 0 .5rem;font-size:var(--step-0)}
.mine-list ul{list-style:none;margin:0;padding:0;display:grid;gap:.35rem}
.mine-list li{display:flex;gap:.75rem}
.mine-list .d{min-width:3.5rem;color:var(--muted);font-variant-numeric:tabular-nums}
.mine-list p{margin:.6rem 0 0;font-size:var(--step--1)}
@media (max-width:40rem){.mine-title{display:none}}
@media print{.mine-list p{display:none}}`;

function show() {
  let events: MyEvent[];
  try {
    events = readMyEvents(localStorage.getItem(MY_EVENTS_KEY));
  } catch {
    return;
  }
  document.querySelectorAll(".mine-list,.mine-title").forEach((el) => el.remove());
  document.querySelectorAll(".cell.mine").forEach((el) => el.classList.remove("mine"));
  if (!events.length) return;
  if (!document.getElementById("mine-css")) {
    const style = document.createElement("style");
    style.id = "mine-css";
    style.textContent = CSS;
    document.head.append(style);
  }
  for (const board of document.querySelectorAll<HTMLElement>(".board")) {
    const cells = [...board.querySelectorAll<HTMLElement>("li.cell[data-ad]")];
    if (!cells.length) continue;
    const byDay = eventsByDay(events, cells[0].dataset.ad!, cells.at(-1)!.dataset.ad!);
    if (!byDay.size) continue;
    const rows: [string, MyEvent][] = [];
    for (const cell of cells) {
      const list = byDay.get(cell.dataset.ad!);
      if (!list) continue;
      cell.classList.add("mine");
      const inner = cell.firstElementChild as HTMLElement;
      const label = document.createElement("span");
      label.className = "mine-title";
      label.textContent = list.map((e) => e.title).join(", ");
      const hidden = document.createElement("span");
      hidden.className = "visually-hidden";
      hidden.textContent = `, ${t.yours}: ${label.textContent}`;
      inner.append(label, hidden);
      const bsDay = cell.querySelector(".bs")?.textContent ?? "";
      for (const e of list) if (e.start === cell.dataset.ad || cell === cells[0]) rows.push([bsDay, e]);
    }
    const box = document.createElement("section");
    box.className = "mine-list";
    const h = document.createElement("h2");
    h.textContent = t.mine;
    const ul = document.createElement("ul");
    for (const [day, e] of rows) {
      const li = document.createElement("li");
      const d = document.createElement("span");
      d.className = "d";
      d.textContent = day;
      const what = document.createElement("span");
      what.textContent = e.title + (e.time ? ` · ${dig(e.time)}` : "");
      li.append(d, what);
      ul.append(li);
    }
    const p = document.createElement("p");
    const a = document.createElement("a");
    a.href = en ? "/ics/en" : "/ics";
    a.textContent = t.manage;
    p.append(a);
    box.append(h, ul, p);
    // After the month's festival list, where there is one.
    const after = board.nextElementSibling?.classList.contains("month-festivals") ? board.nextElementSibling : board;
    after.after(box);
  }
}

show();
// Changed in another tab, at /ics.
addEventListener("storage", (e) => {
  if (e.key === MY_EVENTS_KEY) show();
});
