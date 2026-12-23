"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, Minus, Plus, ScanLine, Star } from "lucide-react";
import { DemoFrame, PanelTitle, PrimaryButton } from "@/components/features/clinic/demos/kit";
import { ORDER_STATUS_GUEST_LABEL, ORDER_STATUS_LABEL, nextOrderStatus, type OrderStatus } from "@/lib/restaurant/constants";
import { computeTotals, formatMoney } from "@/lib/restaurant/pricing";
import { cn } from "@/lib/utils";
import { CATEGORIES, DietMark, GST_PERCENT, GuestPhone, MENU, RESTAURANT, StatusBadge, itemById } from "../sample";

type View = "menu" | "cart" | "tracking";
const TRACK_STEPS: OrderStatus[] = ["placed", "accepted", "preparing", "ready", "served"];
const TONE: Record<OrderStatus, "new" | "work" | "ready" | "done" | "warn"> = { placed: "new", accepted: "work", preparing: "work", ready: "ready", served: "done", completed: "done", cancelled: "warn" };

const EARLIER = [
  { n: 1041, table: "Table 9", items: "1 Veg Biryani, 2 Sweet Lassi", status: "preparing" as OrderStatus },
  { n: 1040, table: "Table 2", items: "3 Butter Naan, 1 Dal Makhani", status: "ready" as OrderStatus },
];

export default function QrOrderingDemo() {
  const [view, setView] = useState<View>("menu");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<OrderStatus | null>(null);

  const lines = Object.entries(cart).filter(([, q]) => q > 0).map(([id, quantity]) => ({ item: itemById(id), quantity }));
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const totals = computeTotals(lines.map((l) => ({ unitPrice: l.item.price, quantity: l.quantity })), { taxPercent: GST_PERCENT });

  // The kitchen moves the order along by itself, so the guest sees each step.
  useEffect(() => {
    if (!status || status === "served") return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setStatus((s) => (s ? nextOrderStatus(s) : s)), calm ? 600 : 2200);
    return () => clearTimeout(t);
  }, [status]);

  const add = (id: string, d: number) => setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(20, (c[id] ?? 0) + d)) }));
  const reset = () => { setView("menu"); setCart({}); setStatus(null); setCategory(CATEGORIES[0]); };
  const place = () => { setStatus("placed"); setView("tracking"); };

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="border-b border-slate-200 bg-slate-50 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle aside={<span className="inline-flex items-center gap-1 text-[11px] text-[var(--m-text-tertiary)]"><ScanLine className="size-3.5" aria-hidden /> Scanned at Table 4</span>}>Guest&apos;s phone</PanelTitle>
        <GuestPhone title={RESTAURANT} subtitle="Table 4 · Dine-in">
          {view === "menu" && (
            <>
              <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-3 py-2.5">
                {CATEGORIES.map((c) => (
                  <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)} className={cn("shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors", c === category ? "bg-emerald-600 !text-white" : "bg-slate-100 text-slate-600 hover:bg-emerald-50")}>
                    {c}
                  </button>
                ))}
              </div>
              <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                {MENU.filter((i) => i.category === category).map((i) => (
                  <li key={i.id} className={cn("flex gap-2.5 px-3 py-3", i.soldOut && "opacity-55")}>
                    <DietMark diet={i.diet} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0f172a]">
                        {i.name}
                        {i.featured && <Star className="size-3 fill-amber-400 text-amber-400" aria-label="Chef's special" />}
                      </p>
                      <p className="text-[10.5px] leading-snug text-[#64748b]">{i.description}</p>
                      <p className="mt-0.5 text-[12px] font-semibold text-[#0f172a]">{formatMoney(i.price)}</p>
                    </div>
                    {i.soldOut ? (
                      <span className="self-center rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">Sold out</span>
                    ) : cart[i.id] ? (
                      <Stepper qty={cart[i.id]} onMinus={() => add(i.id, -1)} onPlus={() => add(i.id, 1)} name={i.name} />
                    ) : (
                      <button type="button" onClick={() => add(i.id, 1)} className="self-center rounded-lg border border-emerald-600 px-3 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-50">ADD</button>
                    )}
                  </li>
                ))}
              </ul>
              <div className="border-t border-slate-100 p-3">
                <button type="button" disabled={!count} onClick={() => setView("cart")} className="flex w-full items-center justify-between rounded-xl bg-emerald-600 px-4 py-2.5 text-[12px] font-semibold !text-white transition-opacity disabled:opacity-40">
                  <span>{count ? `${count} item${count > 1 ? "s" : ""} · ${formatMoney(totals.subtotal)}` : "Add dishes to order"}</span>
                  <span>View cart</span>
                </button>
              </div>
            </>
          )}

          {view === "cart" && (
            <>
              <button type="button" onClick={() => setView("menu")} className="flex items-center gap-1.5 border-b border-slate-100 px-3 py-2.5 text-[11px] font-semibold text-emerald-700">
                <ArrowLeft className="size-3.5" aria-hidden /> Back to menu
              </button>
              <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                {lines.map(({ item, quantity }) => (
                  <li key={item.id} className="flex items-center gap-2.5 px-3 py-2.5">
                    <DietMark diet={item.diet} />
                    <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#0f172a]">{item.name}</span>
                    <Stepper qty={quantity} onMinus={() => add(item.id, -1)} onPlus={() => add(item.id, 1)} name={item.name} />
                    <span className="w-14 text-right text-[12px] font-semibold tabular-nums text-[#0f172a]">{formatMoney(item.price * quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="space-y-1 border-t border-slate-100 px-3 pt-2.5 text-[11px] text-[#475569]">
                <Row label="Subtotal" value={formatMoney(totals.subtotal)} />
                <Row label={`GST (${GST_PERCENT}%)`} value={formatMoney(totals.taxAmount)} />
                <Row label="Total" value={formatMoney(totals.total)} strong />
              </div>
              <div className="p-3">
                <button type="button" disabled={!count} onClick={place} className="w-full rounded-xl bg-emerald-600 py-2.5 text-[12px] font-semibold !text-white disabled:opacity-40">
                  Place order · {formatMoney(totals.total)}
                </button>
              </div>
            </>
          )}

          {view === "tracking" && status && (
            <div className="flex flex-1 flex-col p-4">
              <p className="text-[11px] text-[#64748b]">Order #1042 · Table 4</p>
              <p className="mt-0.5 text-[15px] font-bold text-[#0f172a]" aria-live="polite">{ORDER_STATUS_GUEST_LABEL[status]}</p>
              <ol className="mt-4 space-y-3">
                {TRACK_STEPS.map((s) => {
                  const done = TRACK_STEPS.indexOf(s) <= TRACK_STEPS.indexOf(status);
                  return (
                    <li key={s} className="flex items-center gap-2.5">
                      <span className={cn("grid size-5 place-items-center rounded-full transition-colors", done ? "bg-emerald-600" : "border border-slate-300 bg-white")}>
                        {done && <Check className="size-3 stroke-[3] text-[#ffffff]" aria-hidden />}
                      </span>
                      <span className={cn("text-[12px]", done ? "font-semibold text-[#0f172a]" : "text-[#94a3b8]")}>{ORDER_STATUS_LABEL[s]}</span>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-auto rounded-xl bg-[#ecfdf5] p-3 text-[11px] leading-snug text-[#065f46]">
                Updates also arrive on WhatsApp. Pay the bill by UPI from this page when you are done.
              </div>
            </div>
          )}
        </GuestPhone>
      </div>

      <div className="p-4 sm:p-6">
        <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">Updates live</span>}>Your Live Orders screen</PanelTitle>
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {status && (
            <li className="flex items-start gap-3 bg-amber-50/60 px-3.5 py-3 duration-500 animate-in fade-in slide-in-from-top-1 motion-reduce:animate-none">
              <OrderRow n={1042} table="Table 4" items={lines.map((l) => `${l.quantity} ${l.item.name}`).join(", ")} status={status} total={formatMoney(totals.total)} fresh={status === "placed"} />
            </li>
          )}
          {EARLIER.map((o) => (
            <li key={o.n} className="flex items-start gap-3 px-3.5 py-3">
              <OrderRow n={o.n} table={o.table} items={o.items} status={o.status} />
            </li>
          ))}
        </ul>
        {!status && <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-center text-[12px] text-[var(--m-text-tertiary)]">Add a few dishes on the guest&apos;s phone and place the order. It appears here with the table number, and your staff hear an alert.</p>}
        {status && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <PrimaryButton onClick={() => setStatus((s) => (s ? nextOrderStatus(s) ?? s : s))} disabled={status === "served"}>
              {status === "served" ? "Order served" : `Move to ${ORDER_STATUS_LABEL[nextOrderStatus(status)!]}`}
            </PrimaryButton>
            <span className="text-[11px] text-[var(--m-text-tertiary)]">Or wait: the demo kitchen moves it along.</span>
          </div>
        )}
      </div>
    </DemoFrame>
  );
}

function OrderRow({ n, table, items, status, total, fresh }: { n: number; table: string; items: string; status: OrderStatus; total?: string; fresh?: boolean }) {
  return (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-bold tabular-nums text-[var(--m-text-secondary)]">{table.replace("Table ", "T")}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-[var(--m-text-heading)]">
          #{n} · {table}
          {fresh && <span className="size-1.5 animate-ping rounded-full bg-amber-500 motion-reduce:animate-none" aria-hidden />}
        </span>
        <span className="block truncate text-[11px] text-[var(--m-text-tertiary)]">{items}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <StatusBadge tone={TONE[status]}>{ORDER_STATUS_LABEL[status]}</StatusBadge>
        {total && <span className="text-[11px] font-semibold tabular-nums text-[var(--m-text-secondary)]">{total}</span>}
      </span>
    </>
  );
}

function Stepper({ qty, onMinus, onPlus, name }: { qty: number; onMinus: () => void; onPlus: () => void; name: string }) {
  return (
    <span className="flex shrink-0 items-center self-center rounded-lg border border-emerald-600 text-emerald-700">
      <button type="button" onClick={onMinus} aria-label={`One less ${name}`} className="px-1.5 py-1 hover:bg-emerald-50"><Minus className="size-3" /></button>
      <span className="min-w-4 text-center text-[11px] font-bold tabular-nums">{qty}</span>
      <button type="button" onClick={onPlus} aria-label={`One more ${name}`} className="px-1.5 py-1 hover:bg-emerald-50"><Plus className="size-3" /></button>
    </span>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <p className={cn("flex justify-between", strong && "pt-1 text-[12px] font-bold text-[#0f172a]")}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
}
