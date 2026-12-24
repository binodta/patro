/**
 * /alerts in the browser: asks /api/alerts and /api/incidents, and again
 * every 10 minutes while the page is in view. If BIPAD cannot be reached, it
 * sorts the copy it has by this device's clock (a warning may have ended
 * since) and says the copy is old.
 */
import type { RangeFile } from "@patro/core";
import { parseAlerts, parseIncidents, sortAlerts, type Alert, type Incident } from "../../lib/alerts/alerts.ts";
import { fmt } from "../../lib/alerts/days.ts";
import { readAt, renderAlerts, renderIncidents } from "../../lib/alerts/render.ts";

const data = document.querySelector<HTMLElement>("#alerts-data");
if (data) {
  const lang = data.dataset.lang === "en" ? "en" : "ne";
  const carried = JSON.parse(data.textContent ?? "{}") as { alerts: Alert[] | null; incidents: Incident[] | null; read: number; range: RangeFile };
  const f = fmt(carried.range, lang);
  let alerts = carried.alerts;
  let read = carried.read;
  let stale = true;
  const box = (name: string) => document.querySelector(`[data-${name}]`) as HTMLElement;

  const draw = () => {
    box("alerts").innerHTML = renderAlerts(alerts && sortAlerts(alerts, Date.now()), f, Date.now(), stale);
    box("read").textContent = readAt(read, f);
  };

  // nginx marks a copy it keeps while BIPAD is down (deploy/nginx.conf).
  const get = async <T>(path: string, parse: (json: unknown) => T): Promise<{ value: T; stale: boolean }> => {
    const res = await fetch(path, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(String(res.status));
    return { value: parse(await res.json()), stale: res.headers.get("X-Cache-Status") === "STALE" };
  };

  let last = 0;
  const refresh = async () => {
    last = Date.now();
    const [a, i] = await Promise.allSettled([get("/api/alerts", parseAlerts), get("/api/incidents", parseIncidents)]);
    if (a.status === "fulfilled") {
      alerts = a.value.value;
      stale = a.value.stale;
      if (!stale) read = Date.now();
    } else {
      // The build's copy, or the last one read here, is now old.
      stale = true;
    }
    if (i.status === "fulfilled") box("incidents").innerHTML = renderIncidents(i.value.value, f);
    box("stale").hidden = !stale;
    draw();
  };

  void refresh();
  const TEN_MINUTES = 600_000;
  setInterval(() => document.hidden || void refresh(), TEN_MINUTES);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - last > TEN_MINUTES) void refresh();
  });
}
