/**
 * Income tax on a resident person's employment income in Nepal, at the
 * rates for fiscal year 2083/84 (from Shrawan 2083, mid-July 2026), from
 * the Inland Revenue Department's notice for the year (.arch/0008,
 * ird.gov.np/content/13609, read 2026-12-23), the 10% rebate for women
 * included (its item 10). The same slabs apply to single people and couples
 * this year.
 */

export const FISCAL_YEAR = "2083/84";

/** Upper limit of each slab (Infinity for the last) and its rate. */
export const SLABS: [number, number][] = [
  [1_000_000, 0.01],
  [1_500_000, 0.1],
  [2_500_000, 0.2],
  [4_000_000, 0.27],
  [Infinity, 0.29],
];

/** Deduction limits. */
export const RETIREMENT_CAP = 500_000; // and a third of income
export const LIFE_INSURANCE_CAP = 40_000;
export const HEALTH_INSURANCE_CAP = 20_000;
/** A resident woman with only employment income: 10% off the tax. */
export const WOMAN_REBATE = 0.1;

export interface TaxInput {
  /** Yearly employment income, before deductions. */
  income: number;
  /** Contributions to EPF, CIT, SSF or an approved pension fund in the year. */
  retirement: number;
  lifeInsurance: number;
  healthInsurance: number;
  /** Contributes to the SSF or a pension fund: no 1% on the first slab. */
  ssf: boolean;
  /** A resident woman whose income is only from employment. */
  woman: boolean;
}

export interface SlabRow {
  from: number;
  to: number;
  rate: number;
  taxed: number;
  tax: number;
}

export interface TaxResult {
  deductions: number;
  taxable: number;
  rows: SlabRow[];
  /** Tax before the rebate. */
  gross: number;
  rebate: number;
  tax: number;
}

export function incomeTax(input: TaxInput): TaxResult {
  const retirement = Math.min(input.retirement, RETIREMENT_CAP, input.income / 3);
  const deductions =
    Math.max(0, retirement) +
    Math.min(Math.max(0, input.lifeInsurance), LIFE_INSURANCE_CAP) +
    Math.min(Math.max(0, input.healthInsurance), HEALTH_INSURANCE_CAP);
  const taxable = Math.max(0, input.income - deductions);
  const rows: SlabRow[] = [];
  let from = 0;
  for (const [to, slabRate] of SLABS) {
    const rate = from === 0 && input.ssf ? 0 : slabRate;
    const taxed = Math.max(0, Math.min(taxable, to) - from);
    rows.push({ from, to, rate, taxed, tax: taxed * rate });
    from = to;
  }
  const gross = rows.reduce((s, r) => s + r.tax, 0);
  const rebate = input.woman ? gross * WOMAN_REBATE : 0;
  return { deductions, taxable, rows, gross, rebate, tax: gross - rebate };
}
