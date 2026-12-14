"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Ban, IndianRupee, Receipt, ShoppingBag, UtensilsCrossed } from "lucide-react";

import { AreaChart, BarList, Donut } from "@/components/dashboard/charts";
import { LoadState, PageHeader, Panel, money, useRestaurantData, useSettings } from "@/components/restaurant/shared";
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

interface Analytics {
  range: number;
  kpis: { revenue: number; revenueTrend: number; orders: number; ordersTrend: number; averageOrder: number; itemsSold: number; cancelled: number; cancelRate: number; collected: number };
  series: { days: string[]; revenue: number[]; orders: number[] };
  byHour: Array<{ label: string; value: number }>;
  topItemsByQty: Array<{ name: string; qty: number; revenue: number }>;
  topItemsByRevenue: Array<{ name: string; qty: number; revenue: number }>;
  byTable: Array<{ label: string; value: number }>;
  byMethod: Array<{ label: string; value: number }>;
  bySource: Array<{ label: string; value: number }>;
}

function Trend({ value }: { value: number }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[11px] font-medium", value >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
      {value >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(value)}%
    </span>
  );
}

function Kpi({ label, value, icon: Icon, children }: { label: string; value: string; icon: React.ElementType; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
      <div className="flex items-center justify-between">
        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon className="size-3.5" /></span>
      </div>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
      <div className="mt-0.5 text-[11px] text-muted-foreground">{children}</div>
    </div>
  );
}

export default function SalesAnalyticsPage() {
  const [days, setDays] = useState(30);
  const { data, error, loading, reload } = useRestaurantData<Analytics>(`/analytics?days=${days}`, { kinds: ["order", "payment"], pollMs: 120_000 });
  const currency = useSettings()?.currency ?? "INR";
  const m = (n: number) => money(n, currency);
  const k = data?.kpis;
  const vs = days === 1 ? "vs yesterday" : `vs previous ${days} days`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales & Analytics"
        subtitle="Revenue, best sellers and busy hours from your orders."
        actions={
          <div className="flex rounded-lg border border-border bg-card p-0.5">
            {[1, 7, 30, 90].map((d) => (
              <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={cn("rounded-md px-3 py-1 text-xs font-medium", days === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>{d === 1 ? "Today" : `${d}d`}</button>
            ))}
          </div>
        }
      />
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {data && k && (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              <Kpi label="Revenue" value={m(k.revenue)} icon={IndianRupee}><Trend value={k.revenueTrend} /> {vs}</Kpi>
              <Kpi label="Orders" value={k.orders.toLocaleString()} icon={Receipt}><Trend value={k.ordersTrend} /> {vs}</Kpi>
              <Kpi label="Avg order value" value={m(k.averageOrder)} icon={ShoppingBag}>per order</Kpi>
              <Kpi label="Items sold" value={k.itemsSold.toLocaleString()} icon={UtensilsCrossed}>collected {m(k.collected)}</Kpi>
              <Kpi label="Cancelled" value={k.cancelled.toLocaleString()} icon={Ban}>{k.cancelRate}% of orders</Kpi>
            </div>

            {days > 1 && (
              <Panel title="Revenue & orders by day">
                <AreaChart labels={data.series.days} series={[{ name: "Revenue", values: data.series.revenue, color: "#10b981" }, { name: "Orders", values: data.series.orders, color: "#3b82f6" }]} />
              </Panel>
            )}

            <div className="grid gap-5 lg:grid-cols-3">
              <Panel title="Best sellers (quantity)">
                <BarList items={data.topItemsByQty.map((i) => ({ label: i.name, value: i.qty, hint: m(i.revenue) }))} empty="No orders in this period." />
              </Panel>
              <Panel title="Top revenue dishes">
                <BarList items={data.topItemsByRevenue.map((i) => ({ label: i.name, value: i.revenue }))} format={m} empty="No orders in this period." />
              </Panel>
              <Panel title="Busy hours (orders)">
                <BarList items={data.byHour.filter((h) => h.value > 0)} empty="No orders in this period." />
              </Panel>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <Panel title="Revenue by table">
                <BarList items={data.byTable} format={m} empty="No orders in this period." />
              </Panel>
              <Panel title="Payments by method">
                <Donut items={data.byMethod.map((x) => ({ label: PAYMENT_METHOD_LABEL[x.label as PaymentMethod] ?? x.label, value: Math.round(x.value) }))} center="collected" />
              </Panel>
              <Panel title="Where orders come from">
                <Donut items={data.bySource} center="orders" />
              </Panel>
            </div>
          </>
        )}
      </LoadState>
    </div>
  );
}
