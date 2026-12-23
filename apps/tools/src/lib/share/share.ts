/**
 * The cost of buying and selling listed shares on NEPSE (.arch/0008):
 * broker commission by SEBON's slabs (from Jestha 1, 2081), the SEBON fee,
 * the DP charge, and capital gains tax on a resident person's profit at the
 * rates published in the Gazette on 22 September 2026 (31 Bhadra 2083).
 */

/** Upper limit of each commission slab (Infinity for the last) and its rate. */
export const COMMISSION: [number, number][] = [
  [50_000, 0.0036],
  [500_000, 0.0033],
  [2_000_000, 0.0031],
  [10_000_000, 0.0027],
  [Infinity, 0.0024],
];
/** The least a broker charges for a trade, in rupees. */
export const MIN_COMMISSION = 10;
export const SEBON_FEE = 0.00015;
export const DP_CHARGE = 25;
/** Capital gains tax for a resident person: held 365 days or less, and longer. */
export const CGT_SHORT = 0.05;
export const CGT_LONG = 0.0375;

/** The whole amount is charged at the rate of the slab it falls in. */
export function commissionRate(amount: number): number {
  return COMMISSION.find(([upTo]) => amount <= upTo)![1];
}

export const commissionOn = (amount: number) => Math.max(MIN_COMMISSION, amount * commissionRate(amount));

export interface Side {
  amount: number;
  commission: number;
  sebon: number;
  dp: number;
  /** Paid in all when buying; received when selling. */
  total: number;
}

export function buy(units: number, price: number): Side {
  const amount = units * price;
  const commission = commissionOn(amount);
  const sebon = amount * SEBON_FEE;
  return { amount, commission, sebon, dp: DP_CHARGE, total: amount + commission + sebon + DP_CHARGE };
}

export interface Sale extends Side {
  /** Received less the cost of buying, before tax. */
  profit: number;
  tax: number;
  net: number;
}

/** A sale, its profit over `cost` (what buying cost in all) and the tax on it. */
export function sell(units: number, price: number, cost: number, long: boolean): Sale {
  const amount = units * price;
  const commission = commissionOn(amount);
  const sebon = amount * SEBON_FEE;
  const total = amount - commission - sebon - DP_CHARGE;
  const profit = total - cost;
  const tax = profit > 0 ? profit * (long ? CGT_LONG : CGT_SHORT) : 0;
  return { amount, commission, sebon, dp: DP_CHARGE, total, profit, tax, net: total - tax };
}

/**
 * A share's price adjusted at book closure for a bonus and a right issue,
 * each in percent of shares held; a right share is paid for at `rightPrice`
 * (usually the Rs 100 face value). Bonus: price ÷ (1 + bonus). Right:
 * (price + right × rightPrice) ÷ (1 + right). NEPSE publishes no formula
 * for both at once: this applies the right first, then the bonus.
 */
export function adjustedPrice(price: number, bonusPct: number, rightPct: number, rightPrice = 100): number {
  const right = rightPct / 100;
  return (price + right * rightPrice) / (1 + right) / (1 + bonusPct / 100);
}

/** An IPO lottery gives each winner 10 units: the share of applicants who win. */
export const IPO_LOT = 10;
export function allotmentChance(unitsOffered: number, applicants: number): number {
  return Math.min(1, Math.floor(unitsOffered / IPO_LOT) / applicants);
}
