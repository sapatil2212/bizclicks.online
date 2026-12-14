"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Bell, BellOff, ChefHat, Clock, Expand, Loader2, Shrink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { moveOrder } from "@/components/restaurant/order-dialogs";
import { DietMark, EmptyState, LoadState, PageHeader, minutesSince, since, useRestaurantData, useRestaurantLive } from "@/components/restaurant/shared";
import { playChime, useSoundSetting } from "@/components/restaurant/sound";
import type { Order } from "@/components/restaurant/types";
import type { OrderStatus } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

const LANES: Array<{ title: string; statuses: string[]; action: { to: OrderStatus; label: string } | null; tone: string }> = [
  { title: "New", statuses: ["placed"], action: { to: "preparing", label: "Start" }, tone: "border-sky-500" },
  { title: "Preparing", statuses: ["accepted", "preparing"], action: { to: "ready", label: "Ready" }, tone: "border-amber-500" },
  { title: "Ready to serve", statuses: ["ready"], action: { to: "served", label: "Served" }, tone: "border-emerald-500" },
];

/** Kitchen Display: big, glanceable tickets; tap to move them along. */
export default function KitchenDisplayPage() {
  const { data, setData, error, loading, reload } = useRestaurantData<Order[]>("/orders?scope=active", { kinds: ["order"], pollMs: 20_000 });
  const [busy, setBusy] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useSoundSetting();
  const [full, setFull] = useState(false);
  const [, tick] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  // Re-render every 30s so ticket timers stay current.
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 30_000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useRestaurantLive((e) => {
    if (e.event === "created" && soundOn) playChime();
  }, ["order"]);

  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch {
      toast.error("Full screen is not available in this browser.");
    }
  };

  const bump = async (o: Order, to: OrderStatus) => {
    setBusy(o.id);
    try {
      const updated = await moveOrder(o, to);
      setData((list) => (list ?? []).map((x) => (x.id === o.id ? updated : x)).filter((x) => x.status !== "served" && x.status !== "completed" && x.status !== "cancelled"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(null);
    }
  };

  const orders = (data ?? []).filter((o) => o.status !== "served");

  return (
    <div ref={root} className={cn("space-y-4", full && "overflow-y-auto bg-background p-5")}>
      <PageHeader
        title="Kitchen Display"
        subtitle="Oldest tickets first. Tickets turn red after 20 minutes."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setSoundOn(!soundOn)} className="gap-1.5">{soundOn ? <Bell className="size-3.5" /> : <BellOff className="size-3.5" />} Sound</Button>
            <Button variant="outline" size="sm" onClick={toggleFull} className="gap-1.5">{full ? <Shrink className="size-3.5" /> : <Expand className="size-3.5" />} {full ? "Exit full screen" : "Full screen"}</Button>
          </>
        }
      />
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {!orders.length ? (
          <EmptyState icon={ChefHat} title="All clear" text="New tickets appear here the moment a guest orders." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {LANES.map((lane) => {
              const list = orders.filter((o) => lane.statuses.includes(o.status));
              return (
                <section key={lane.title} className="min-w-0">
                  <h2 className="mb-2 flex items-center justify-between text-sm font-bold uppercase tracking-wider">
                    {lane.title} <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">{list.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {list.map((o) => {
                      const mins = minutesSince(o.createdAt);
                      return (
                        <article key={o.id} className={cn("rounded-xl border-l-4 border-y border-r border-border/70 bg-card p-4", lane.tone, mins >= 20 && "bg-red-500/5 ring-1 ring-red-500/40")}>
                          <header className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-lg font-black leading-none">#{o.orderNumber}</p>
                              <p className="mt-1 text-sm font-semibold">{o.tableName ?? (o.orderType === "takeaway" ? "Takeaway" : "Counter")}</p>
                            </div>
                            <span className={cn("flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold tabular-nums", mins >= 20 ? "bg-red-500 text-white" : mins >= 10 ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted")}>
                              <Clock className="size-3" /> {since(o.createdAt)}
                            </span>
                          </header>
                          <ul className="mt-3 space-y-1.5">
                            {o.items.map((i) => (
                              <li key={i.id} className="flex items-start gap-2">
                                <span className="min-w-7 rounded-md bg-primary/10 px-1.5 text-center text-base font-black text-primary">{i.quantity}</span>
                                <span className="min-w-0 flex-1 text-base font-semibold leading-snug">
                                  <span className="inline-flex items-center gap-1.5"><DietMark diet={i.dietType} />{i.name}</span>
                                  {i.notes && <span className="block text-sm font-medium text-amber-600 dark:text-amber-400">→ {i.notes}</span>}
                                </span>
                              </li>
                            ))}
                          </ul>
                          {o.notes && <p className="mt-2 rounded-md bg-amber-500/10 px-2 py-1 text-sm font-medium text-amber-700 dark:text-amber-300">{o.notes}</p>}
                          {lane.action && (
                            <Button className="mt-3 h-10 w-full text-sm font-bold" disabled={busy === o.id} onClick={() => bump(o, lane.action!.to)}>
                              {busy === o.id && <Loader2 className="size-4 animate-spin" />} {lane.action.label}
                            </Button>
                          )}
                        </article>
                      );
                    })}
                    {!list.length && <p className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">No tickets</p>}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </LoadState>
    </div>
  );
}
