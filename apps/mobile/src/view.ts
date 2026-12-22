import { dayView as coreDayView, type BSDate, type DayView } from "@patro/core";
import { eventsFor, range } from "./data";

/** Everything shown about one BS day, from the bundled data. */
export function dayView(bs: BSDate): DayView | null {
  return coreDayView(range, eventsFor, bs);
}
