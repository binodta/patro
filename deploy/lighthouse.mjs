// Checks Lighthouse reports of the live site against the timing budget of
// .arch/0001 §3b: LCP under 1.5 s and CLS under 0.05, on Lighthouse's
// default mobile profile (a mid-range phone on slow 4G). Prints a Markdown
// table, and exits 1 if a page is over budget.
//   node deploy/lighthouse.mjs lh-*.json
import { readFileSync } from "node:fs";

const LCP_MS = 1500;
const CLS = 0.05;

let failed = false;
console.log("| Page | LCP | CLS | Performance | Accessibility | Best practices | SEO |");
console.log("|---|---|---|---|---|---|---|");
for (const file of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(file, "utf8"));
  if (r.runtimeError) {
    failed = true;
    console.log(`| ${r.requestedUrl} | Lighthouse could not load the page: ${r.runtimeError.code} | | | | | |`);
    continue;
  }
  const lcp = r.audits["largest-contentful-paint"].numericValue;
  const cls = r.audits["cumulative-layout-shift"].numericValue;
  const score = (c) => Math.round((r.categories[c]?.score ?? 0) * 100);
  const over = lcp > LCP_MS || cls > CLS;
  failed ||= over;
  console.log(
    `| ${r.finalDisplayedUrl} | ${(lcp / 1000).toFixed(2)} s | ${cls.toFixed(3)} | ` +
      `${score("performance")} | ${score("accessibility")} | ${score("best-practices")} | ${score("seo")} |` +
      (over ? " **over budget**" : ""),
  );
}
process.exit(failed ? 1 : 0);
