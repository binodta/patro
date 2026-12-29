/**
 * The language script both sites inline (design/lang.ts), run against a
 * small stand-in for the page: storage, the address, and the switch link.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { LANG_KEY, langHead } from "../../../../design/lang.ts";

type Listener = (event: Record<string, unknown>) => void;

function page(opts: { lang: "ne" | "en"; twin: string | null; saved?: string; path?: string; search?: string; hash?: string; broken?: boolean }) {
  const store = new Map<string, string>();
  if (opts.saved !== undefined) store.set(LANG_KEY, opts.saved);
  const localStorage = {
    getItem(k: string) {
      if (opts.broken) throw new Error("SecurityError");
      return store.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      if (opts.broken) throw new Error("SecurityError");
      store.set(k, v);
    },
  };
  const went: string[] = [];
  const location = {
    pathname: opts.path ?? "/calendar",
    search: opts.search ?? "",
    hash: opts.hash ?? "",
    replace: (u: string) => went.push(u),
  };
  const root = { style: { visibility: "" } };
  const listeners = new Map<string, Listener[]>();
  const on = (type: string, f: Listener) => listeners.set(type, [...(listeners.get(type) ?? []), f]);
  const document = { documentElement: root, addEventListener: on };
  const context = { document, localStorage, location, addEventListener: on };
  runInNewContext(langHead(opts.lang, opts.twin), context);
  const fire = (type: string, event: Record<string, unknown>) => (listeners.get(type) ?? []).forEach((f) => f(event));
  return {
    store,
    went,
    root,
    fire,
    tapSwitch: (lang: string) => fire("click", { target: { closest: (s: string) => (s === "a[data-lang]" ? { getAttribute: () => lang } : null) } }),
    tapElsewhere: () => fire("click", { target: { closest: () => null } }),
  };
}

test("with no choice saved, every page stays in its own language", () => {
  const p = page({ lang: "ne", twin: "/calendar/en" });
  assert.deepEqual(p.went, []);
  assert.equal(p.root.style.visibility, "");
});

test("a saved language sends the page to its twin, with its query and hash", () => {
  const p = page({ lang: "ne", twin: "/ics/en", saved: "en", path: "/ics", search: "?shared=1", hash: "#e=abc" });
  assert.deepEqual(p.went, ["/ics/en?shared=1#e=abc"]);
  assert.equal(p.root.style.visibility, "hidden");
});

test("a page already in the saved language, or with no twin, stays", () => {
  assert.deepEqual(page({ lang: "en", twin: "/calendar", saved: "en" }).went, []);
  assert.deepEqual(page({ lang: "ne", twin: null, saved: "en" }).went, []);
  assert.deepEqual(page({ lang: "ne", twin: "/calendar/en", saved: "fr" }).went, []);
  assert.deepEqual(page({ lang: "ne", twin: "/calendar/en", saved: "en", broken: true }).went, []);
});

test("tapping the switch saves its language; other taps do not", () => {
  const p = page({ lang: "ne", twin: "/calendar/en" });
  p.tapElsewhere();
  assert.equal(p.store.get(LANG_KEY), undefined);
  p.tapSwitch("en");
  assert.equal(p.store.get(LANG_KEY), "en");
});

test("a page back from the back/forward cache checks again", () => {
  const p = page({ lang: "en", twin: "/calendar", saved: "en", path: "/calendar/en" });
  p.store.set(LANG_KEY, "ne");
  p.fire("pageshow", { persisted: false });
  assert.deepEqual(p.went, []);
  p.fire("pageshow", { persisted: true });
  assert.deepEqual(p.went, ["/calendar"]);
});

test("a page hidden for a move it then did not make shows again", () => {
  const p = page({ lang: "ne", twin: "/calendar/en", saved: "en" });
  p.store.set(LANG_KEY, "ne");
  p.fire("pageshow", { persisted: true });
  assert.equal(p.root.style.visibility, "");
});
