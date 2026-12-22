import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fareByKm, findRoutes, type Route } from "./fare.ts";

const { routes } = JSON.parse(readFileSync(new URL("./routes.json", import.meta.url), "utf8")) as { routes: Route[] };

test("the notice's list: Kathmandu–Pokhara", () => {
  const r = findRoutes(routes, "kathmandu pokhara").find((x) => x.route === "Kathmandu-Pokhara")!;
  assert.deepEqual([r.km, r.normal, r.deluxe, r.super], [202, 783, 940, 1128]);
});

test("every listed route: deluxe is 20% over normal, super deluxe 20% over deluxe", () => {
  assert.equal(routes.length, 280);
  for (const r of routes) {
    assert.ok(Math.abs(r.deluxe - r.normal * 1.2) <= 1, r.route);
    assert.ok(Math.abs(r.super - r.deluxe * 1.2) <= 1, r.route);
  }
});

test("a fare by distance", () => {
  assert.deepEqual(fareByKm(100, "mid"), { normal: 361, deluxe: 433, super: 520 });
  assert.equal(fareByKm(300, "long").normal, 1056);
});

test("search ignores case and order", () => {
  assert.ok(findRoutes(routes, "POKHARA kathmandu").length >= 1);
  assert.equal(findRoutes(routes, "zzz").length, 0);
});

test("either spelling of a place finds it", () => {
  assert.equal(findRoutes(routes, "dhangadhi").length, findRoutes(routes, "dhangadi").length);
  assert.ok(findRoutes(routes, "dhangadhi").some((r) => r.route === "Kathmandu-Dhangadi"));
});
