// Fails from 30 days before a page's yearly rates run out, so the weekly run
// (.github/workflows/rates.yml) emails the owner while there is time to read
// the new Finance Acts. Add a page's year here when its rates change yearly.
import { readFileSync } from "node:fs";
import { nextFiscalYear } from "../src/lib/fiscal.ts";
import { FISCAL_YEAR as tax } from "../src/lib/tax/tax.ts";
import { FISCAL_YEAR as vehicleTax } from "../src/lib/vehicle/tax.ts";

const NOTICE_DAYS = 30;
const range = JSON.parse(readFileSync(new URL("../../../data/range.json", import.meta.url), "utf8"));
// A date to pretend it is, for testing: node check-rates.mjs 2027-07-01
const now = process.argv[2] ? Date.parse(process.argv[2]) : Date.now();
if (Number.isNaN(now)) throw new Error(`not a date: ${process.argv[2]}`);

// /salary uses /tax's rates and year.
for (const [page, year] of Object.entries({ "/tax and /salary": tax, "/vehicle-tax": vehicleTax })) {
  const until = nextFiscalYear(year, range);
  const days = Math.ceil((Date.parse(until) - now) / 86_400_000);
  const due = days <= NOTICE_DAYS;
  console.log(`${due ? "::error::" : ""}${page}: the ${year} rates ${days > 0 ? `end in ${days} days` : "have ended"} (new year from ${until})`);
  if (due) process.exitCode = 1;
}
