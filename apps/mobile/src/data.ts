/**
 * The calendar data bundled into the app (scripts/bundle-data.mjs), and the
 * live Nepal day. The app does no date logic of its own: it reads @patro/core.
 */
import { nepalDay, nextNepalMidnight, type EventsFile } from "@patro/core";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { events, range } from "./generated/data";

export { range };

export function eventsFor(year: number): EventsFile | undefined {
  return events[year];
}

/**
 * Today's AD day in Nepal (`YYYY-MM-DD`). It turns over at Nepal midnight
 * while the app is open, and is rechecked whenever the app comes back.
 */
export function useNepalToday(): string {
  const [day, setDay] = useState(() => nepalDay(Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = Date.now();
      setDay(nepalDay(now));
      clearTimeout(timer);
      timer = setTimeout(tick, nextNepalMidnight(now) - now + 500);
    };
    tick();
    const sub = AppState.addEventListener("change", (state) => state === "active" && tick());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return day;
}
