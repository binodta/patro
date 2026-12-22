/** /fuel: the current prices from /api/fuel, into the groups the page drew. */
import { adDate, money } from "../../lib/format.ts";
import { FUELS, parseFuel, type FuelGroup } from "../../lib/prices/prices.ts";
import { live } from "../../scripts/live.ts";

const box = document.querySelector<HTMLElement>("[data-fuel]");
if (box) {
  const lang = box.dataset.lang === "en" ? "en" : "ne";
  const names = JSON.parse(document.querySelector("[data-fuel-names]")?.textContent ?? "{}");
  // The build could not read NOC: draw the groups as the page would have.
  const draw = (groups: FuelGroup[]) => {
    for (const g of groups) {
      const section = document.createElement("section");
      section.className = "group";
      const h2 = document.createElement("h2");
      h2.textContent = lang === "en" ? (names.groups[g.ne] ?? g.ne) : g.ne;
      const places = document.createElement("p");
      places.className = "note";
      places.textContent = g.places.map((p) => (lang === "en" ? p.en : p.ne)).join(", ");
      const table = document.createElement("table");
      const body = table.createTBody();
      for (const f of FUELS) {
        const tr = body.insertRow();
        const th = document.createElement("th");
        th.scope = "row";
        th.textContent = names.fuels[f][lang === "en" ? 1 : 0];
        tr.append(th);
        tr.insertCell().dataset.price = `${g.id}-${f}`;
      }
      section.append(h2, places, table);
      box.append(section);
    }
  };
  void live("/api/fuel", parseFuel, (groups) => {
    const latest = groups.map((g) => g.date).sort().at(-1);
    if (latest) {
      (document.querySelector("[data-date]") as HTMLElement).textContent = adDate(latest, lang);
      (document.querySelector("[data-date-label]") as HTMLElement).hidden = false;
    }
    if (!box.children.length) draw(groups);
    for (const g of groups) {
      for (const [fuel, price] of Object.entries(g.prices)) {
        const cell = document.querySelector(`[data-price="${g.id}-${fuel}"]`);
        if (cell) cell.textContent = `Rs ${money(price, lang)}`;
      }
    }
  });
}
