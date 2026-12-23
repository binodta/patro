import assert from "node:assert/strict";
import { test } from "node:test";
import { planUpdate, type Manifest } from "./plan.ts";

const A = { version: "a".repeat(16), revision: 4 };
const B = { version: "b".repeat(16), revision: 5 };
const C = { version: "c".repeat(16), revision: 6 };
const site = (set: object): Manifest => ({ schema: 1, version: "", files: [], ...set });

test("a newer set on the site is downloaded", () => {
  assert.equal(planUpdate(site(B), A, A), "download");
  assert.equal(planUpdate(site(C), B, A), "download");
});

test("the set in use is kept", () => {
  assert.equal(planUpdate(site(A), A, A), "keep");
  assert.equal(planUpdate(site(B), B, A), "keep");
});

test("an older set never replaces a newer one", () => {
  assert.equal(planUpdate(site(A), B, B), "keep"); // the app was released before the site
  assert.equal(planUpdate(site(A), B, A), "keep"); // the site was rolled back whole
  assert.equal(planUpdate(site({ version: C.version }), A, A), "keep"); // a site from before revisions
});

test("a correction that restores the bundled files drops the download", () => {
  assert.equal(planUpdate(site({ ...A, revision: 6 }), B, A), "bundled");
});

test("a manifest this app does not understand changes nothing", () => {
  assert.equal(planUpdate(site({ ...B, schema: 2 }), A, A), "keep");
  assert.equal(planUpdate(site({ ...B, version: "../../x" }), A, A), "keep");
  assert.equal(planUpdate(site({ ...B, revision: "9x" }), A, A), "keep");
});
