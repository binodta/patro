/**
 * Take-home pay on a monthly salary in Nepal (.arch/0008), on top of the
 * income tax in ../tax/tax.ts (the same fiscal year and slabs).
 *
 * Contributions are on the basic salary only, never allowances:
 * - SSF (Social Security Fund, formal-sector scheme, ssf.gov.np): 11% from
 *   the employee and 20% from the employer, 31% in all. The employer's 20%
 *   holds its provident fund and gratuity shares, so there are none besides.
 * - Provident fund outside the SSF (Labour Act 2074, s. 52 and 53): 10% from
 *   the employee, 10% from the employer, and the employer's 8.33% gratuity.
 * - One month's basic salary a year as festival allowance, paid at Dashain
 *   (Labour Act 2074, s. 37).
 *
 * For income tax, what the employer pays into a retirement fund for the
 * employee is employment income (Income Tax Act 2058, s. 8(2)(f)), and all
 * retirement contributions, the employee's CIT included, are then deducted
 * up to the cap in tax.ts. Gratuity is treated as deposited into an approved
 * fund, as s. 53 asks; paid in cash instead, it would be taxed as income with
 * no deduction. SSF members do not pay the 1% on the first slab; others do.
 */
import { incomeTax, type TaxResult } from "../tax/tax.ts";

export const SSF_EMPLOYEE = 0.11;
export const SSF_EMPLOYER = 0.2;
export const PF_EMPLOYEE = 0.1;
export const PF_EMPLOYER = 0.1;
export const GRATUITY = 0.0833;

/** Where the retirement contributions go. */
export type Scheme = "ssf" | "pf" | "none";

export interface SalaryInput {
  /** Monthly basic salary. */
  basic: number;
  /** Other monthly pay: allowances, overtime averaged over the year. */
  allowances: number;
  scheme: Scheme;
  /** The employee's own monthly deposit into the Citizen Investment Trust. */
  cit: number;
  /** Yearly premiums. */
  lifeInsurance: number;
  healthInsurance: number;
  /** One month's basic as festival allowance this year. */
  festival: boolean;
  /** A resident woman whose income is only from employment. */
  woman: boolean;
}

export interface SalaryResult {
  basicMonth: number;
  allowancesMonth: number;
  /** Monthly cash pay before deductions: basic and allowances. */
  grossMonth: number;
  /** Yearly cash pay before deductions, festival allowance included. */
  grossYear: number;
  festival: number;
  /** Taken from the pay each month. */
  employeeMonth: number;
  citMonth: number;
  /** Paid by the employer on top of the pay, each month. */
  employerMonth: number;
  /** Of employerMonth, the gratuity share (PF scheme only; in the SSF it is inside the 20%). */
  gratuityMonth: number;
  /** Everything that goes into the person's funds in a year. */
  savedYear: number;
  tax: TaxResult;
  /** Tax spread evenly over the twelve months, as most employers deduct it. */
  taxMonth: number;
  /** A regular month's pay in hand. */
  takeHomeMonth: number;
  /** The year's pay in hand, festival allowance included. */
  takeHomeYear: number;
  /** What the job costs the employer in a year. */
  costYear: number;
}

const rates: Record<Scheme, { employee: number; employer: number; gratuity: number }> = {
  ssf: { employee: SSF_EMPLOYEE, employer: SSF_EMPLOYER, gratuity: 0 },
  pf: { employee: PF_EMPLOYEE, employer: PF_EMPLOYER + GRATUITY, gratuity: GRATUITY },
  none: { employee: 0, employer: 0, gratuity: 0 },
};

export function takeHome(input: SalaryInput): SalaryResult {
  const basic = Math.max(0, input.basic);
  const allowances = Math.max(0, input.allowances);
  const cit = Math.max(0, input.cit);
  const r = rates[input.scheme];
  const grossMonth = basic + allowances;
  const festival = input.festival ? basic : 0;
  const grossYear = grossMonth * 12 + festival;
  const employeeMonth = basic * r.employee;
  const employerMonth = basic * r.employer;
  const gratuityMonth = basic * r.gratuity;
  const savedYear = (employeeMonth + employerMonth + cit) * 12;
  const tax = incomeTax({
    income: grossYear + employerMonth * 12,
    retirement: savedYear,
    lifeInsurance: input.lifeInsurance,
    healthInsurance: input.healthInsurance,
    ssf: input.scheme === "ssf",
    woman: input.woman,
  });
  const taxMonth = tax.tax / 12;
  return {
    basicMonth: basic,
    allowancesMonth: allowances,
    grossMonth,
    grossYear,
    festival,
    employeeMonth,
    citMonth: cit,
    employerMonth,
    gratuityMonth,
    savedYear,
    tax,
    taxMonth,
    takeHomeMonth: grossMonth - employeeMonth - cit - taxMonth,
    takeHomeYear: grossYear - (employeeMonth + cit) * 12 - tax.tax,
    costYear: grossYear + employerMonth * 12,
  };
}
