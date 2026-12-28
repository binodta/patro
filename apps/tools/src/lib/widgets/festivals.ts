/**
 * The major festivals as the widgets read them at build time, from the
 * generated data/festivals.json, in the calendar's order. Build time only:
 * nothing here reaches the browser.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { MajorFestival } from "@patro/core";

let cache: MajorFestival[] | undefined;

export function majorFestivals(): MajorFestival[] {
  cache ??= (JSON.parse(readFileSync(join(process.cwd(), "../../data/festivals.json"), "utf8")) as { festivals: MajorFestival[] }).festivals;
  return cache;
}

export const festivalSlugs = () => majorFestivals().map((f) => f.slug);
