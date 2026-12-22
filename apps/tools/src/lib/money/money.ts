/**
 * VAT and fixed deposits (.arch/0008), as Nepal's law sets them: VAT is
 * 13% (Value Added Tax Act, 2052), and banks withhold 6% of an
 * individual's deposit interest as final tax (Income Tax Act, 2058, s. 88).
 */

export const VAT_RATE = 13;

/** A price before VAT, and the VAT on it, from either the price before or after. */
export function vat(amount: number, includes: boolean): { net: number; vat: number; gross: number } {
  const net = includes ? amount / (1 + VAT_RATE / 100) : amount;
  const gross = includes ? amount : amount * (1 + VAT_RATE / 100);
  return { net, vat: gross - net, gross };
}

/** The tax withheld from an individual's interest: 6%. */
export const INTEREST_TAX = 6;

export type Payout = 1 | 4 | 12; // times a year: yearly, quarterly (most banks), monthly

export interface Deposit {
  principal: number;
  /** Interest a year, in percent. */
  annualRate: number;
  months: number;
  /** How often interest is paid. */
  payout: Payout;
  /** Whether paid interest (after tax) is added to the deposit. */
  reinvest: boolean;
}

/**
 * What a fixed deposit earns: each payout's interest on the balance, less
 * 6% tax, added to the balance if reinvested. A last part-period earns
 * its share. Rounded only for display.
 */
export function fixedDeposit(d: Deposit): { interest: number; tax: number; net: number; maturity: number } {
  const periodMonths = 12 / d.payout;
  let balance = d.principal;
  let interest = 0;
  let tax = 0;
  for (let m = 0; m < d.months; m += periodMonths) {
    const share = Math.min(periodMonths, d.months - m) / periodMonths;
    const earned = (balance * d.annualRate * share) / 100 / d.payout;
    const withheld = (earned * INTEREST_TAX) / 100;
    interest += earned;
    tax += withheld;
    if (d.reinvest) balance += earned - withheld;
  }
  const net = interest - tax;
  return { interest, tax, net, maturity: d.principal + net };
}
