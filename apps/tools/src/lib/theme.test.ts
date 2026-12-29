/**
 * The theme scripts both sites inline (design/theme.ts), run against a small
 * stand-in for the page: storage, the device's setting, the header button and
 * the two theme-color tags.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { BAR, THEME_KEY, themeHead, themeSwitch } from "../../../../design/theme.ts";

type Listener = (event: Record<string, unknown>) => void;

function page(opts: { saved?: string; deviceDark?: boolean; storage?: "ok" | "broken" } = {}) {
  const store = new Map<string, string>();
  if (opts.saved !== undefined) store.set(THEME_KEY, opts.saved);
  const broken = opts.storage === "broken";
  const localStorage = {
    getItem(k: string) {
      if (broken) throw new Error("SecurityError");
      return store.has(k) ? store.get(k)! : null;
    },
    setItem(k: string, v: string) {
      if (broken) throw new Error("QuotaExceededError");
      store.set(k, v);
    },
    removeItem(k: string) {
      store.delete(k);
    },
  };
  const deviceListeners: Listener[] = [];
  const system = {
    matches: opts.deviceDark ?? false,
    addEventListener: (_: string, f: Listener) => deviceListeners.push(f),
  };
  const attrs = new Map<string, string>();
  const clicks: Listener[] = [];
  const button = {
    hidden: true,
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    addEventListener: (_: string, f: Listener) => clicks.push(f),
  };
  const metas = [{ content: BAR.light }, { content: BAR.dark }];
  const root = { dataset: {} as Record<string, string> };
  const windowListeners = new Map<string, Listener[]>();
  const document = {
    documentElement: root,
    querySelector: (s: string) => (s === ".theme-switch" ? button : null),
    querySelectorAll: (s: string) => (s === 'meta[name="theme-color"]' ? metas : []),
  };
  const context = {
    document,
    localStorage,
    matchMedia: () => system,
    addEventListener: (type: string, f: Listener) => {
      windowListeners.set(type, [...(windowListeners.get(type) ?? []), f]);
    },
  };
  return {
    store,
    root,
    button,
    attrs,
    metas,
    head: () => runInNewContext(themeHead, context),
    switch: () => runInNewContext(themeSwitch, context),
    tap: () => clicks.forEach((f) => f({})),
    device: (dark: boolean) => {
      system.matches = dark;
      deviceListeners.forEach((f) => f({}));
    },
    fire: (type: string, event: Record<string, unknown>) => (windowListeners.get(type) ?? []).forEach((f) => f(event)),
  };
}

test("with no choice, the page follows the device and sets nothing", () => {
  const p = page({ deviceDark: true });
  p.head();
  p.switch();
  assert.equal(p.root.dataset.theme, undefined);
  assert.equal(p.attrs.get("aria-pressed"), "true");
  assert.equal(p.button.hidden, false);
});

test("a saved choice is applied in the head, before the page paints", () => {
  const p = page({ saved: "dark", deviceDark: false });
  p.head();
  assert.equal(p.root.dataset.theme, "dark");
  assert.deepEqual(
    p.metas.map((m) => m.content),
    [BAR.dark, BAR.dark],
  );
});

test("anything else in storage is ignored", () => {
  const p = page({ saved: "sepia" });
  p.head();
  assert.equal(p.root.dataset.theme, undefined);
});

test("a tap saves the choice, even when it matches the device", () => {
  const p = page({ deviceDark: false });
  p.head();
  p.switch();
  p.tap();
  assert.equal(p.store.get(THEME_KEY), "dark");
  assert.equal(p.root.dataset.theme, "dark");
  p.tap();
  // Light is what the device shows, and it is still kept as the choice.
  assert.equal(p.store.get(THEME_KEY), "light");
  assert.equal(p.root.dataset.theme, "light");
  assert.equal(p.attrs.get("aria-pressed"), "false");
});

test("the choice holds when the device changes later", () => {
  const p = page({ saved: "light", deviceDark: false });
  p.head();
  p.switch();
  p.device(true);
  assert.equal(p.root.dataset.theme, "light");
  assert.equal(p.attrs.get("aria-pressed"), "false");
  assert.equal(p.store.get(THEME_KEY), "light");
});

test("with no choice, a device change is followed", () => {
  const p = page({ deviceDark: false });
  p.head();
  p.switch();
  p.device(true);
  assert.equal(p.attrs.get("aria-pressed"), "true");
  assert.equal(p.metas[0].content, BAR.dark);
});

test("a choice made in another tab, or before Back, is applied", () => {
  const p = page({ deviceDark: false });
  p.head();
  p.switch();
  p.store.set(THEME_KEY, "dark");
  p.fire("storage", { key: THEME_KEY });
  assert.equal(p.root.dataset.theme, "dark");
  p.store.set(THEME_KEY, "light");
  p.fire("pageshow", { persisted: false });
  assert.equal(p.root.dataset.theme, "dark");
  p.fire("pageshow", { persisted: true });
  assert.equal(p.root.dataset.theme, "light");
  p.fire("storage", { key: "patro-calendar" });
  assert.equal(p.root.dataset.theme, "light");
});

test("with storage blocked, the switch still works for this page", () => {
  const p = page({ storage: "broken", deviceDark: false });
  p.head();
  p.switch();
  p.tap();
  assert.equal(p.root.dataset.theme, "dark");
  p.fire("pageshow", { persisted: true });
  assert.equal(p.root.dataset.theme, "dark");
});
