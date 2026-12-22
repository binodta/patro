import assert from "node:assert/strict";
import { test } from "node:test";
import { dateInWords, ordinal } from "./datewords.ts";

test("ordinals", () => {
  assert.deepEqual([1, 2, 3, 7, 12, 20, 21, 30, 32].map(ordinal), ["first", "second", "third", "seventh", "twelfth", "twentieth", "twenty-first", "thirtieth", "thirty-second"]);
});

test("a date in words", () => {
  const d = { year: 2083, month: 9, day: 7, monthName: "पुष", weekday: "मंगलबार" };
  assert.equal(dateInWords(d, "ne"), "विक्रम संवत् दुई हजार त्रियासी साल पुष महिना सात गते, मंगलबार");
  assert.equal(dateInWords({ ...d, monthName: "Poush", weekday: "Tuesday" }, "en"), "Tuesday, the seventh of Poush, two thousand eighty-three BS");
  assert.equal(dateInWords({ ...d, monthName: "Poush", weekday: undefined }, "en"), "The seventh of Poush, two thousand eighty-three BS");
});
