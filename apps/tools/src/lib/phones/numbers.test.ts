import assert from "node:assert/strict";
import { test } from "node:test";
import { categories, entries, lastChecked, matches, searchKey, sources, telHref } from "./numbers.ts";

test("every entry has a category, a source and a number in a dialable form", () => {
  const ids = new Set<string>();
  for (const e of entries) {
    assert.ok(!ids.has(e.id), `duplicate id ${e.id}`);
    ids.add(e.id);
    assert.ok(categories.some((c) => c.id === e.cat), e.id);
    assert.ok(e.src.length > 0 && e.src.every((s) => s in sources), e.id);
    assert.ok(e.nums.length > 0, e.id);
    for (const { n } of e.nums) assert.match(n, /^(\d{3,5}|0\d{1,2}-\d{6,7}|9[78]\d{8}|1660\d{7})$/, `${e.id}: ${n}`);
  }
});

test("no number is listed twice", () => {
  const all = entries.flatMap((e) => e.nums.map((x) => x.n));
  assert.equal(new Set(all).size, all.length);
});

test("every category has numbers", () => {
  for (const c of categories) assert.ok(entries.some((e) => e.cat === c.id), c.id);
});

test("sources are official https pages with a date", () => {
  for (const s of Object.values(sources)) {
    assert.match(s.url, /^https:\/\//);
    assert.match(s.checked, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(lastChecked, "2026-12-27");
});

test("tel links", () => {
  assert.equal(telHref("100"), "tel:100");
  assert.equal(telHref("1098"), "tel:1098");
  assert.equal(telHref("01-5321119"), "tel:+97715321119");
  assert.equal(telHref("061-462761"), "tel:+97761462761");
  assert.equal(telHref("9851289445"), "tel:+9779851289445");
  assert.equal(telHref("16600141516"), "tel:16600141516");
});

test("the core emergency numbers", () => {
  const n = (id: string) => entries.find((e) => e.id === id)!.nums[0].n;
  assert.deepEqual([n("police"), n("fire"), n("ambulance"), n("traffic")], ["100", "101", "102", "103"]);
});

test("search: either language, Devanagari digits, numbers with or without dashes", () => {
  const key = (id: string) => {
    const e = entries.find((x) => x.id === id)!;
    const c = categories.find((x) => x.id === e.cat)!;
    return searchKey(e, c.ne, c.en);
  };
  assert.ok(matches(key("ambulance"), "Ambulance"));
  assert.ok(matches(key("ambulance"), "एम्बुलेन्स"));
  assert.ok(matches(key("ambulance"), "१०२"));
  assert.ok(matches(key("bir"), "015321119"));
  assert.ok(matches(key("bir"), "01-5321119"));
  assert.ok(matches(key("bir"), "hospital bir"));
  assert.ok(!matches(key("bir"), "pokhara"));
});
