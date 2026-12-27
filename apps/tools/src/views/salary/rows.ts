/** /salary's table, a month and a year side by side: built at build time and again in the browser. */
import { rupees } from "../../lib/format.ts";
import type { Scheme, SalaryResult } from "../../lib/salary/salary.ts";
import type { Locale } from "../../lib/site.ts";

const words = {
  en: {
    basic: "Basic salary", allowances: "Allowances", festival: "Dashain allowance", gross: "Gross pay",
    ssf: "Your SSF (11%)", pf: "Your provident fund (10%)", cit: "CIT", tax: "Income tax", net: "Take-home pay",
    employerSsf: "Your employer's SSF (20%)", employerPf: "Your employer's provident fund (10%)", gratuity: "Gratuity (8.33%)",
    saved: "Saved in your funds", cost: "Cost to your employer",
  },
  ne: {
    basic: "आधारभूत तलब", allowances: "भत्ता", festival: "दसैं खर्च", gross: "कुल तलब",
    ssf: "तपाईंको एसएसएफ (११%)", pf: "तपाईंको सञ्चय कोष (१०%)", cit: "नागरिक लगानी कोष", tax: "आयकर", net: "हातमा आउने तलब",
    employerSsf: "कार्यालयको एसएसएफ (२०%)", employerPf: "कार्यालयको सञ्चय कोष (१०%)", gratuity: "उपदान (८.३३%)",
    saved: "तपाईंका कोषमा बचत", cost: "कार्यालयलाई लाग्ने खर्च",
  },
};

export function rows(r: SalaryResult, lang: Locale, scheme: Scheme): string {
  const w = words[lang];
  const rs = (n: number) => rupees(n, lang);
  const minus = (n: number) => (n > 0 ? `−${rs(n)}` : rs(0));
  const row = (label: string, month: string, year: string, cls = "") =>
    `<tr${cls ? ` class="${cls}"` : ""}><th scope="row">${label}</th><td>${month}</td><td>${year}</td></tr>`;
  const own = scheme === "ssf" ? w.ssf : w.pf;
  const out = [row(w.basic, rs(r.basicMonth), rs(r.basicMonth * 12))];
  if (r.allowancesMonth) out.push(row(w.allowances, rs(r.allowancesMonth), rs(r.allowancesMonth * 12)));
  if (r.festival) out.push(row(w.festival, "—", rs(r.festival)));
  out.push(row(w.gross, rs(r.grossMonth), rs(r.grossYear), "sum"));
  if (scheme !== "none") out.push(row(own, minus(r.employeeMonth), minus(r.employeeMonth * 12)));
  if (r.citMonth) out.push(row(w.cit, minus(r.citMonth), minus(r.citMonth * 12)));
  out.push(row(w.tax, minus(r.taxMonth), minus(r.tax.tax)));
  out.push(row(w.net, rs(r.takeHomeMonth), rs(r.takeHomeYear), "sum"));
  if (scheme === "ssf") out.push(row(w.employerSsf, rs(r.employerMonth), rs(r.employerMonth * 12), "aside"));
  if (scheme === "pf") {
    const pf = r.employerMonth - r.gratuityMonth;
    out.push(row(w.employerPf, rs(pf), rs(pf * 12), "aside"));
    out.push(row(w.gratuity, rs(r.gratuityMonth), rs(r.gratuityMonth * 12), "aside"));
  }
  if (r.savedYear) out.push(row(w.saved, rs(r.savedYear / 12), rs(r.savedYear), "aside"));
  out.push(row(w.cost, rs(r.costYear / 12), rs(r.costYear), "aside"));
  return out.join("");
}
