/**
 * Order totals for the restaurant module. Money is kept in paise (integer
 * minor units) while adding up, so 0.1 + 0.2 style float drift never reaches
 * a bill.
 */

const toMinor = (n: number) => Math.round(n * 100);
const toMajor = (n: number) => n / 100;

export interface PricedLine {
  unitPrice: number;
  quantity: number;
}

export interface OrderTotals {
  subtotal: number;
  taxAmount: number;
  serviceCharge: number;
  discount: number;
  total: number;
}

export function lineTotal(line: PricedLine): number {
  return toMajor(toMinor(line.unitPrice) * line.quantity);
}

/**
 * Service charge applies to the subtotal; tax applies to subtotal plus
 * service charge (as on most Indian restaurant bills). The discount comes
 * off the end and never takes the total below zero.
 */
export function computeTotals(lines: PricedLine[], opts: { taxPercent?: number; serviceChargePercent?: number; discount?: number } = {}): OrderTotals {
  const subtotal = lines.reduce((sum, l) => sum + toMinor(l.unitPrice) * l.quantity, 0);
  const service = Math.round((subtotal * (opts.serviceChargePercent ?? 0)) / 100);
  const tax = Math.round(((subtotal + service) * (opts.taxPercent ?? 0)) / 100);
  const gross = subtotal + service + tax;
  const discount = Math.min(Math.max(0, toMinor(opts.discount ?? 0)), gross);
  return {
    subtotal: toMajor(subtotal),
    serviceCharge: toMajor(service),
    taxAmount: toMajor(tax),
    discount: toMajor(discount),
    total: toMajor(gross - discount),
  };
}

/** unpaid | partial | paid from what has been received so far. */
export function paymentStatusFor(total: number, paid: number): 'unpaid' | 'partial' | 'paid' {
  const t = toMinor(total);
  const p = toMinor(paid);
  if (p <= 0) return t <= 0 ? 'paid' : 'unpaid';
  return p >= t ? 'paid' : 'partial';
}

export function formatMoney(amount: number | string | null | undefined, currency = 'INR'): string {
  const n = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

/** upi://pay deep link for the guest to pay the balance from any UPI app. */
export function upiPayLink(input: { upiId: string; payeeName?: string | null; amount: number; note?: string }): string {
  const q = new URLSearchParams({ pa: input.upiId, pn: input.payeeName || 'Restaurant', am: input.amount.toFixed(2), cu: 'INR' });
  if (input.note) q.set('tn', input.note.slice(0, 50));
  return `upi://pay?${q.toString()}`;
}
