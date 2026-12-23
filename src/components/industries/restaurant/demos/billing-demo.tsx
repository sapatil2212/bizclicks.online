"use client";

import { useState } from "react";
import { Banknote, CreditCard, IndianRupee, Smartphone, type LucideIcon } from "lucide-react";
import { Chip, DemoFrame, PanelTitle } from "@/components/features/clinic/demos/kit";
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/restaurant/constants";
import { computeTotals, formatMoney, paymentStatusFor } from "@/lib/restaurant/pricing";
import { cn } from "@/lib/utils";
import { DietMark, GST_PERCENT, GuestPhone, RESTAURANT, SERVICE_PERCENT, StatusBadge, itemById } from "../sample";

const LINES = [
  { id: "pt", quantity: 2 },
  { id: "dm", quantity: 1 },
  { id: "bn", quantity: 3 },
  { id: "lassi", quantity: 2 },
].map((l) => ({ item: itemById(l.id), quantity: l.quantity }));

const DISCOUNTS = [0, 50, 100];
const METHODS: { method: PaymentMethod; icon: LucideIcon }[] = [
  { method: "cash", icon: Banknote },
  { method: "card", icon: CreditCard },
  { method: "upi", icon: Smartphone },
];

interface Payment { id: number; method: PaymentMethod; amount: number }

export default function BillingDemo() {
  const [service, setService] = useState(true);
  const [discount, setDiscount] = useState(0);
  const [payments, setPayments] = useState<Payment[]>([]);

  const totals = computeTotals(LINES.map((l) => ({ unitPrice: l.item.price, quantity: l.quantity })), {
    taxPercent: GST_PERCENT,
    serviceChargePercent: service ? SERVICE_PERCENT : 0,
    discount,
  });
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const balance = Math.max(0, Math.round((totals.total - paid) * 100) / 100);
  const status = paymentStatusFor(totals.total, paid);

  /** Cash pays ₹500 at a time so a split bill is easy to try; card and UPI pay the rest. */
  const pay = (method: PaymentMethod) => {
    if (balance <= 0) return;
    const amount = method === "cash" ? Math.min(500, balance) : balance;
    setPayments((p) => [...p, { id: Date.now(), method, amount }]);
  };
  const reset = () => { setService(true); setDiscount(0); setPayments([]); };

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle aside={<StatusBadge tone={status === "paid" ? "ready" : status === "partial" ? "new" : "muted"}>{status === "paid" ? "Paid" : status === "partial" ? "Partly paid" : "Unpaid"}</StatusBadge>}>Order #1042 · Table 4</PanelTitle>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {LINES.map(({ item, quantity }) => (
            <li key={item.id} className="flex items-center gap-2.5 px-3.5 py-2.5 text-[12px]">
              <DietMark diet={item.diet} />
              <span className="flex-1 text-[var(--m-text-primary)]">{quantity} × {item.name}</span>
              <span className="tabular-nums text-[var(--m-text-secondary)]">{formatMoney(item.price * quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-1.5 px-1 text-[12px] text-[var(--m-text-secondary)]">
          <Line label="Subtotal" value={totals.subtotal} />
          {service && <Line label={`Service charge (${SERVICE_PERCENT}%)`} value={totals.serviceCharge} />}
          <Line label={`GST (${GST_PERCENT}%)`} value={totals.taxAmount} />
          {totals.discount > 0 && <Line label="Discount" value={-totals.discount} />}
          <p className="flex justify-between border-t border-slate-200 pt-2 text-[14px] font-bold text-[var(--m-text-heading)]"><span>Total</span><span className="tabular-nums">{formatMoney(totals.total)}</span></p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Chip active={service} onClick={() => setService((s) => !s)}>Service charge {service ? "on" : "off"}</Chip>
          <span className="ml-1 text-[11px] text-[var(--m-text-tertiary)]">Discount:</span>
          {DISCOUNTS.map((d) => (
            <Chip key={d} active={discount === d} onClick={() => setDiscount(d)}>{d ? formatMoney(d) : "None"}</Chip>
          ))}
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[12px] font-semibold text-[var(--m-text-heading)]">Record a payment</p>
          <div className="flex flex-wrap gap-2">
            {METHODS.map(({ method, icon: Icon }) => (
              <button key={method} type="button" disabled={balance <= 0} onClick={() => pay(method)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-[var(--m-text-secondary)] transition-colors hover:border-emerald-500 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40">
                <Icon className="size-4" aria-hidden />
                {PAYMENT_METHOD_LABEL[method]} {method === "cash" ? formatMoney(Math.min(500, balance)) : formatMoney(balance)}
              </button>
            ))}
          </div>
          {payments.length > 0 && (
            <ul className="mt-3 space-y-1 text-[12px]" aria-live="polite">
              {payments.map((p) => (
                <li key={p.id} className="flex justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-900 duration-300 animate-in fade-in motion-reduce:animate-none">
                  <span>{PAYMENT_METHOD_LABEL[p.method]}</span>
                  <span className="font-semibold tabular-nums">{formatMoney(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle>Guest&apos;s phone</PanelTitle>
        <GuestPhone title={RESTAURANT} subtitle="Order #1042 · Your bill">
          <div className="flex flex-1 flex-col items-center justify-center p-5 text-center">
            <p className="text-[11px] text-[#64748b]">{balance > 0 ? "Amount to pay" : "All paid"}</p>
            <p className="mt-1 flex items-center text-3xl font-bold tabular-nums text-[#0f172a]" aria-live="polite">
              <IndianRupee className="size-6" aria-hidden />
              {balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </p>
            {paid > 0 && balance > 0 && <p className="mt-1 text-[11px] text-[#64748b]">{formatMoney(paid)} already paid</p>}
            {balance > 0 ? (
              <>
                <button type="button" onClick={() => pay("upi")} className={cn("mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5f259f] py-3 text-[13px] font-bold text-[#ffffff] transition-opacity hover:opacity-90")}>
                  <Smartphone className="size-4" aria-hidden /> Pay with any UPI app
                </button>
                <p className="mt-2 text-[10.5px] leading-snug text-[#64748b]">Opens GPay, PhonePe or Paytm with the amount filled in.</p>
              </>
            ) : (
              <p className="mt-5 rounded-xl bg-[#ecfdf5] px-4 py-3 text-[12px] font-semibold text-[#065f46]">Thank you! Your payment is recorded.</p>
            )}
          </div>
        </GuestPhone>
      </div>
    </DemoFrame>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <p className="flex justify-between">
      <span>{label}</span>
      <span className={cn("tabular-nums", value < 0 && "text-emerald-700")}>{value < 0 ? `− ${formatMoney(-value)}` : formatMoney(value)}</span>
    </p>
  );
}
