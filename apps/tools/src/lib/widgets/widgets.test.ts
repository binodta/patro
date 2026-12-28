import assert from "node:assert/strict";
import { test } from "node:test";
import { WIDGET_KINDS, WIDGET_THEMES, embedCode, embedPath, embedSrc } from "./widgets.ts";

test("embed addresses, by language and theme", () => {
  assert.equal(embedPath("date", "ne"), "/embed/date");
  assert.equal(embedPath("gold", "en"), "/embed/gold/en");
  assert.equal(embedSrc("date", "ne", "auto"), "https://400bc.com/embed/date");
  assert.equal(embedSrc("gold", "en", "dark"), "https://400bc.com/embed/gold/en?theme=dark");
  assert.equal(embedPath("countdown", "ne"), "/embed/countdown");
  assert.equal(embedPath("countdown", "en", "dashain"), "/embed/countdown/dashain/en");
  assert.equal(embedPath("holidays", "en"), "/embed/holidays/en");
  assert.equal(embedSrc("countdown", "ne", "light", "tihar"), "https://400bc.com/embed/countdown/tihar?theme=light");
});

test("the code to paste: an absolute frame and a plain, visible credit", () => {
  for (const kind of WIDGET_KINDS) {
    for (const lang of ["ne", "en"] as const) {
      for (const theme of WIDGET_THEMES) {
        const code = embedCode(kind, lang, theme, { year: 2083 });
        assert.match(code, /<iframe src="https:\/\/400bc\.com\/embed\//);
        assert.match(code, /loading="lazy"/);
        // One link, followed (no rel), named only the site, outside the frame.
        const links = [...code.matchAll(/<a [^>]*>([^<]*)<\/a>/g)];
        assert.equal(links.length, 1);
        assert.equal(links[0][1], "400bc.com");
        assert.doesNotMatch(links[0][0], /rel=|display:\s*none|visibility/);
        assert.ok(code.indexOf("</iframe>") < code.indexOf("<a "));
      }
    }
  }
  assert.match(embedCode("gold", "ne", "auto"), /href="https:\/\/400bc\.com\/gold"/);
  assert.match(embedCode("date", "en", "light"), /href="https:\/\/400bc\.com\/calendar\/en"/);
  assert.match(embedCode("countdown", "ne", "auto", { festival: "dashain" }), /href="https:\/\/400bc\.com\/calendar\/festivals\/dashain"/);
  assert.match(embedCode("countdown", "en", "auto"), /href="https:\/\/400bc\.com\/calendar\/en\/festivals"/);
  assert.match(embedCode("holidays", "ne", "auto", { year: 2083 }), /href="https:\/\/400bc\.com\/calendar\/2083\/holidays"/);
  assert.throws(() => embedCode("holidays", "ne", "auto"));
});
