"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Bell, BellOff, Clock, Loader2, Plus, Receipt, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NewOrderDialog, OrderDetailDialog, advanceLabel, moveOrder } from "@/components/restaurant/order-dialogs";
import { EmptyState, LoadState, OrderStatusBadge, PageHeader, PaymentBadge, inputCls, minutesSince, money, since, useRestaurantData, useRestaurantLive, useSettings } from "@/components/restaurant/shared";
import { playChime, useSoundSetting } from "@/components/restaurant/sound";
import type { Order } from "@/components/restaurant/types";
import { nextOrderStatus, ORDER_STATUS_LABEL } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

type Scope = "active" | "today" | "all";

const COLUMNS: Array<{ key: string; title: string; statuses: string[] }> = [
  { key: "new", title: "New", statuses: ["placed"] },
  { key: "kitchen", title: "In kitchen", statuses: ["accepted", "preparing"] },
  { key: "ready", title: "Ready", statuses: ["ready"] },
  { key: "served", title: "Served", statuses: ["served"] },
];

export default function LiveOrdersPage() {
  const [scope, setScope] = useState<Scope>("active");
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<Order | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useSoundSetting();
  const { profile } = useAuth();
  const q = new URLSearchParams({ scope, ...(search.trim() && scope !== "active" ? { search: search.trim() } : {}) });
  const { data, setData, error, loading, reload } = useRestaurantData<Order[]>(`/orders?${q}`, { kinds: ["order", "payment"], pollMs: 30_000 });
  const settings = useSettings();
  const currency = settings?.currency ?? "INR";

  useRestaurantLive((e) => {
    if (e.event === "created" && soundOn) playChime();
  }, ["order"]);

  const orders = useMemo(() => data ?? [], [data]);
  const replace = (o: Order) => {
    setData((list) => (list ?? []).map((x) => (x.id === o.id ? o : x)).filter((x) => scope !== "active" || !["completed", "cancelled"].includes(x.status)));
    setViewing((v) => (v?.id === o.id ? o : v));
  };

  const advance = async (o: Order) => {
    const next = nextOrderStatus(o.status);
    if (!next) return;
    setBusy(o.id);
    try {
      replace(await moveOrder(o, next));
      toast.success(`#${o.orderNumber}: ${ORDER_STATUS_LABEL[next]}`);
      // For non-active scopes the optimistic update doesn't remove completed /
      // cancelled orders from the list; a fresh fetch ensures the tab is consistent.
      if (scope !== "active") void reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Orders"
        subtitle="Orders from table QR codes and your staff, updated live."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn} className="gap-1.5">
              {soundOn ? <Bell className="size-3.5" /> : <BellOff className="size-3.5" />} Sound {soundOn ? "on" : "off"}
            </Button>
            <Button size="sm" onClick={() => setCreating(true)} className="gap-1.5"><Plus className="size-3.5" /> New order</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-border bg-card p-0.5">
          {(["active", "today", "all"] as Scope[]).map((s) => (
            <button key={s} onClick={() => setScope(s)} aria-pressed={scope === s} className={cn("rounded-md px-3 py-1 text-xs font-medium transition-colors", scope === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>
              {s === "active" ? "Active" : s === "today" ? "Today" : "Last 30 days"}
            </button>
          ))}
        </div>
        {scope !== "active" && (
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input className={`${inputCls} pl-8 pr-8`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order #, guest, phone, table" />
            {search && <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label="Clear search"><X className="size-3.5" /></button>}
          </div>
        )}
      </div>

      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {scope === "active" ? (
          orders.length === 0 ? (
            <EmptyState icon={Receipt} title="No active orders" text="New orders from your table QR codes appear here instantly, with a chime." action={<Button size="sm" onClick={() => setCreating(true)}><Plus className="size-3.5" /> New order</Button>} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {COLUMNS.map((col) => {
                const list = orders.filter((o) => col.statuses.includes(o.status));
                return (
                  <section key={col.key} className="rounded-2xl border border-border/70 bg-muted/30 p-3">
                    <h2 className="mb-3 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {col.title} <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-foreground">{list.length}</span>
                    </h2>
                    <div className="space-y-2.5">
                      {list.map((o) => {
                        const mins = minutesSince(o.createdAt);
                        const label = advanceLabel(o.status);
                        return (
                          <article key={o.id} className={cn("rounded-xl border bg-card p-3 shadow-xs", o.status === "placed" ? "border-sky-500/50" : "border-border/70")}>
                            <button className="block w-full text-left" onClick={() => setViewing(o)}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold">#{o.orderNumber} · {o.tableName ?? (o.orderType === "takeaway" ? "Takeaway" : "Counter")}</span>
                                <span className={cn("flex items-center gap-1 text-[11px] tabular-nums", mins >= 20 ? "font-semibold text-red-600 dark:text-red-400" : "text-muted-foreground")}><Clock className="size-3" />{since(o.createdAt)}</span>
                              </div>
                              <ul className="mt-2 space-y-0.5 text-xs">
                                {o.items.slice(0, 5).map((i) => <li key={i.id} className="truncate">{i.quantity} × {i.name}{i.notes ? <span className="text-amber-600 dark:text-amber-400"> · {i.notes}</span> : null}</li>)}
                                {o.items.length > 5 && <li className="text-muted-foreground">+{o.items.length - 5} more</li>}
                              </ul>
                              {o.notes && <p className="mt-1 truncate text-[11px] text-amber-600 dark:text-amber-400">Note: {o.notes}</p>}
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold tabular-nums">{money(o.total, currency)}</span>
                                <span className="flex items-center gap-1"><OrderStatusBadge status={o.status} /><PaymentBadge status={o.paymentStatus} /></span>
                              </div>
                            </button>
                            {label && (
                              <Button size="sm" className="mt-2.5 w-full" disabled={busy === o.id} onClick={() => advance(o)}>
                                {busy === o.id && <Loader2 className="size-3.5 animate-spin" />} {label}
                              </Button>
                            )}
                          </article>
                        );
                      })}
                      {!list.length && <p className="px-1 py-4 text-center text-xs text-muted-foreground">None</p>}
                    </div>
                  </section>
                );
              })}
            </div>
          )
        ) : orders.length === 0 ? (
          <EmptyState icon={Receipt} title={search ? "No orders match" : "No orders yet"} />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border/70 bg-card">
            <table className="w-full text-sm">
              <thead className="border-b border-border/70 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr><th className="px-4 py-2">Order</th><th className="px-4 py-2">Table</th><th className="px-4 py-2">Guest</th><th className="px-4 py-2">Items</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Payment</th><th className="px-4 py-2 text-right">Total</th><th className="px-4 py-2">Placed</th></tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {orders.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-accent/40" onClick={() => setViewing(o)}>
                    <td className="px-4 py-2.5 font-semibold">#{o.orderNumber}</td>
                    <td className="px-4 py-2.5">{o.tableName ?? (o.orderType === "takeaway" ? "Takeaway" : "Counter")}</td>
                    <td className="px-4 py-2.5">{o.customerName || "—"}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="px-4 py-2.5"><OrderStatusBadge status={o.status} /></td>
                    <td className="px-4 py-2.5"><PaymentBadge status={o.paymentStatus} /></td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{money(o.total, currency)}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </LoadState>

      <OrderDetailDialog order={viewing} currency={currency} restaurantName={profile?.business_name ?? "Restaurant"} onClose={() => setViewing(null)} onChanged={replace} />
      <NewOrderDialog open={creating} onClose={() => setCreating(false)} onCreated={() => void reload()} settings={settings} />
    </div>
  );
}
