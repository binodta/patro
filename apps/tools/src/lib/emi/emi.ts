/**
 * A loan repaid in equal monthly instalments (EMI), with interest on the
 * reducing balance, as Nepal's banks quote home and auto loans.
 */

export interface Loan {
  principal: number;
  /** Interest per year, in percent: 11.5. */
  annualRate: number;
  months: number;
}

export interface YearRow {
  year: number;
  principal: number;
  interest: number;
  /** What is still owed after the year's last instalment. */
  balance: number;
}

/** The monthly instalment: P·r·(1+r)^n / ((1+r)^n − 1), or P/n at 0%. */
export function emi({ principal, annualRate, months }: Loan): number {
  const r = annualRate / 1200;
  if (r === 0) return principal / months;
  const f = (1 + r) ** months;
  return (principal * r * f) / (f - 1);
}

/** Each year's principal and interest, month by month on the reducing balance. */
export function schedule(loan: Loan): YearRow[] {
  const r = loan.annualRate / 1200;
  const pay = emi(loan);
  const rows: YearRow[] = [];
  let balance = loan.principal;
  for (let m = 0; m < loan.months; m++) {
    const interest = balance * r;
    // The last instalment clears what rounding left.
    const principal = m === loan.months - 1 ? balance : pay - interest;
    balance -= principal;
    if (m % 12 === 0) rows.push({ year: rows.length + 1, principal: 0, interest: 0, balance: 0 });
    const row = rows[rows.length - 1];
    row.principal += principal;
    row.interest += interest;
    row.balance = Math.max(0, balance);
  }
  return rows;
}
