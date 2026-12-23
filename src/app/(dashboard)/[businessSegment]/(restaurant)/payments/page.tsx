"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, IndianRupee, Receipt, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BarList } from "@/components/dashboard/charts";
import { OrderDetailDialog } from "@/components/restaurant/order-dialogs";
import { EmptyState, LoadState, PageHeader, Panel, PaymentBadge, StatTile, money, useRestaurantData, useSettings } from "@/components/restaurant/shared";
import type { Order } from "@/components/restaurant/types";
import { useAuth } from "@/hooks/use-auth";
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

interface PaymentsData {
  totals: { collected: number; refunded: number; outstanding: number; count: number };
  byMethod: Array<{ label: string; value: number }>;
  payments: Array<{ id: string; orderId: string; orderNumber: number; tableName: string | null; customerName: string | null; amount: number; method: string; reference: string | null; status: string; createdAt: string }>;
  unpaid: Order[];
}

export default function PaymentsPage() {
  const [days, setDays] = useState(30);
  const { data, error, loading, reload } = useRestaurantData<PaymentsData>(`/payments?days=${days}`, { kinds: ["payment", "order"], pollMs: 60_000 });
  const settings = useSettings();
  const { profile } = useAuth();
  const currency = settings?.currency ?? "INR";
  const [viewing, setViewing] = useState<Order | null>(null);
  const label = (m: string) => PAYMENT_METHOD_LABEL[m as PaymentMethod] ?? m;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        subtitle="Collect bills, record cash, UPI and card payments, and see what is still owed."
        actions={
          <div className="flex rounded-lg border border-border bg-card p-0.5">
            {[1, 7, 30, 90].map((d) => (
              <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={cn("rounded-md px-3 py-1 text-xs font-medium", days === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>{d === 1 ? "Today" : `${d}d`}</button>
            ))}
          </div>
        }
      />
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              <StatTile label="Collected" value={money(data.totals.collected, currency)} sub={`${data.totals.count} payments`} icon={IndianRupee} tone="good" />
              <StatTile label="Outstanding" value={money(data.totals.outstanding, currency)} sub={`${data.unpaid.length} open bills`} icon={AlertCircle} tone={data.totals.outstanding > 0 ? "warn" : undefined} />
              <StatTile label="Refunded" value={money(data.totals.refunded, currency)} icon={Undo2} />
              <StatTile label="Methods accepted" value={String(settings?.paymentMethods.length ?? 0)} sub={settings?.paymentMethods.map(label).join(", ")} icon={CreditCard} />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <Panel title="Open bills" className="lg:col-span-2">
                {!data.unpaid.length ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">Every bill is settled.</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {data.unpaid.map((o) => (
                      <li key={o.id} className="flex items-center gap-3 py-2.5">
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">#{o.orderNumber} · {o.tableName ?? (o.orderType === "takeaway" ? "Takeaway" : "Counter")}</span>
                          <span className="block text-xs text-muted-foreground">{o.customerName || "Guest"} · {new Date(o.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                        </span>
                        <PaymentBadge status={o.paymentStatus} />
                        <span className="w-24 text-right text-sm font-semibold tabular-nums">{money(o.balance, currency)}</span>
                        <Button size="sm" onClick={() => setViewing(o)}>Collect</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="By method">
                <BarList items={data.byMethod.map((m) => ({ label: label(m.label), value: m.value }))} format={(n) => money(n, currency)} empty="No payments in this period." />
                {settings?.upiId ? (
                  <p className="mt-4 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">Guests can pay by UPI to <span className="font-medium text-foreground">{settings.upiId}</span> from their order page. Confirm the amount, then record it here.</p>
                ) : (
                  <p className="mt-4 text-xs text-muted-foreground">Add your UPI ID in <Link href="/restaurant/configuration" className="text-primary hover:underline">Restaurant Settings</Link> so guests can pay from their phones.</p>
                )}
              </Panel>
            </div>

            <Panel title="Recent payments">
              {!data.payments.length ? (
                <EmptyState icon={Receipt} title="No payments in this period" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr><th className="py-2 pr-3">When</th><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Guest</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Reference</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Amount</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {data.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 pr-3 text-xs text-muted-foreground">{new Date(p.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</td>
                          <td className="py-2 pr-3">#{p.orderNumber}{p.tableName ? ` · ${p.tableName}` : ""}</td>
                          <td className="py-2 pr-3">{p.customerName || "—"}</td>
                          <td className="py-2 pr-3">{label(p.method)}</td>
                          <td className="py-2 pr-3 text-xs text-muted-foreground">{p.reference || "—"}</td>
                          <td className="py-2 pr-3"><span className={cn("text-xs capitalize", p.status === "refunded" && "text-muted-foreground")}>{p.status}</span></td>
                          <td className={cn("py-2 text-right tabular-nums", p.status === "refunded" && "line-through text-muted-foreground")}>{money(p.amount, currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </>
        )}
      </LoadState>
      <OrderDetailDialog order={viewing} currency={currency} restaurantName={profile?.business_name ?? "Restaurant"} onClose={() => setViewing(null)} onChanged={(o) => { setViewing(o); void reload(); }} />
    </div>
  );
}
