"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BellRing, Check, CheckCheck, Clock, Droplets, HandPlatter, Receipt, Sparkles, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState, LoadState, PageHeader, minutesSince, rApi, since, useRestaurantData, useRestaurantLive } from "@/components/restaurant/shared";
import { playChime, useSoundSetting } from "@/components/restaurant/sound";
import type { StaffRequest } from "@/components/restaurant/types";
import { REQUEST_TYPE_LABEL, type RequestType } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

const ICON: Record<string, LucideIcon> = { waiter: HandPlatter, bill: Receipt, water: Droplets, cleaning: Sparkles, other: BellRing };

export default function StaffRequestsPage() {
  const [scope, setScope] = useState<"open" | "all">("open");
  const { data, setData, error, loading, reload } = useRestaurantData<StaffRequest[]>(`/requests?scope=${scope}`, { kinds: ["request"], pollMs: 20_000 });
  const [soundOn] = useSoundSetting();
  const [busy, setBusy] = useState<string | null>(null);

  useRestaurantLive((e) => {
    if (e.event === "created" && soundOn) playChime();
  }, ["request"]);

  const setStatus = async (r: StaffRequest, status: "acknowledged" | "resolved") => {
    setBusy(r.id);
    try {
      await rApi(`/requests/${r.id}`, { method: "PATCH", json: { status } });
      setData((list) => (list ?? []).flatMap((x) => (x.id !== r.id ? [x] : scope === "open" && status === "resolved" ? [] : [{ ...x, status }])));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(null);
    }
  };

  const resolveAll = async () => {
    try {
      const r = await rApi<{ resolved: number }>("/requests/resolve-all", { method: "POST" });
      toast.success(`${r.resolved} request(s) resolved`);
      void reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const list = data ?? [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff Requests"
        subtitle="Guests call a waiter, ask for the bill or water from their table's QR page."
        actions={scope === "open" && list.length > 0 ? <Button size="sm" variant="outline" onClick={resolveAll} className="gap-1.5"><CheckCheck className="size-3.5" /> Resolve all</Button> : undefined}
      />
      <div className="flex rounded-lg border border-border bg-card p-0.5 w-fit">
        {(["open", "all"] as const).map((s) => (
          <button key={s} onClick={() => setScope(s)} aria-pressed={scope === s} className={cn("rounded-md px-3 py-1 text-xs font-medium", scope === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>{s === "open" ? "Open" : "Last 7 days"}</button>
        ))}
      </div>
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {!list.length ? (
          <EmptyState icon={BellRing} title={scope === "open" ? "No open requests" : "No requests in the last 7 days"} text="Requests from tables appear here instantly." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((r) => {
              const Icon = ICON[r.type] ?? BellRing;
              const urgent = r.status === "open" && minutesSince(r.createdAt) >= 5;
              return (
                <article key={r.id} className={cn("flex gap-3 rounded-2xl border bg-card p-4", r.status === "open" ? (urgent ? "border-red-500/50" : "border-amber-500/50") : "border-border/70")}>
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", r.status === "resolved" ? "bg-muted text-muted-foreground" : "bg-amber-500/10 text-amber-600")}><Icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{r.tableName ?? "Table"} · {REQUEST_TYPE_LABEL[r.type as RequestType] ?? r.type}</p>
                    {r.note && <p className="mt-0.5 text-xs text-muted-foreground">“{r.note}”</p>}
                    <p className={cn("mt-1 flex items-center gap-1 text-[11px]", urgent ? "font-semibold text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                      <Clock className="size-3" /> {since(r.createdAt)} ago · {r.status}
                    </p>
                    {r.status !== "resolved" && (
                      <div className="mt-2.5 flex gap-2">
                        {r.status === "open" && <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => setStatus(r, "acknowledged")}>On my way</Button>}
                        <Button size="sm" disabled={busy === r.id} onClick={() => setStatus(r, "resolved")} className="gap-1"><Check className="size-3.5" /> Done</Button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </LoadState>
    </div>
  );
}
