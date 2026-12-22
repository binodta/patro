import assert from "node:assert/strict";
import { test } from "node:test";
import { romanize } from "./romanize.ts";

test("names as passports write them", () => {
  assert.equal(romanize("राम बहादुर थापा"), "Ram Bahadur Thapa");
  assert.equal(romanize("सीता कुमारी श्रेष्ठ"), "Sita Kumari Shrestha");
  assert.equal(romanize("विष्णु प्रसाद"), "Bishnu Prasad");
  assert.equal(romanize("नेपाल"), "Nepal");
  assert.equal(romanize("कृष्ण"), "Krishna");
  assert.equal(romanize("लक्ष्मी"), "Lakshmi");
  assert.equal(romanize("चन्द्र"), "Chandra");
  assert.equal(romanize("संगीता"), "Sangita");
  assert.equal(romanize("सम्पत"), "Sampat");
  assert.equal(romanize("र", false), "ra");
  assert.equal(romanize("स्वर", false), "swar");
  assert.equal(romanize("वडा नं. ५", false), "bada nan. 5");
});
