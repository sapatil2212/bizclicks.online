"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Frown, MessageSquareHeart, Smile, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BarList } from "@/components/dashboard/charts";
import { EmptyState, LoadState, PageHeader, Panel, StatTile, useRestaurantData, useSettings } from "@/components/restaurant/shared";
import { cn } from "@/lib/utils";

interface FeedbackData {
  stats: { count: number; average: number; food: number; service: number; happy: number; unhappy: number };
  distribution: Array<{ label: string; value: number }>;
  items: Array<{ id: string; orderNumber: number | null; tableName: string | null; rating: number; foodRating: number | null; serviceRating: number | null; comment: string | null; customerName: string | null; customerPhone: string | null; createdAt: string }>;
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((s) => <Star key={s} className={cn("size-3.5", s <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />)}
    </span>
  );
}

export default function FeedbackPage() {
  const [days, setDays] = useState(90);
  const [filter, setFilter] = useState<"all" | "happy" | "unhappy">("all");
  const { data, error, loading, reload } = useRestaurantData<FeedbackData>(`/feedback?days=${days}`, { kinds: ["feedback"], pollMs: 120_000 });
  const settings = useSettings();
  const items = (data?.items ?? []).filter((f) => filter === "all" || (filter === "happy" ? f.rating >= 4 : f.rating <= 2));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Feedback & Reviews"
        subtitle="Ratings guests leave from their order page after the meal. Happy guests are invited to review you on Google."
        actions={
          <>
            <Button size="sm" variant="outline" render={<Link href="/reviews" />} className="gap-1.5"><Star className="size-3.5" /> Google review campaigns</Button>
            <div className="flex rounded-lg border border-border bg-card p-0.5">
              {[30, 90, 365].map((d) => (
                <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={cn("rounded-md px-3 py-1 text-xs font-medium", days === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>{d === 365 ? "1y" : `${d}d`}</button>
              ))}
            </div>
          </>
        }
      />
      {settings && !settings.googleReviewUrl && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2.5 text-xs">
          Add your Google review link in <Link href="/restaurant/configuration" className="font-medium text-primary hover:underline">Restaurant Settings</Link> so 4 and 5 star guests are asked to review you on Google.
        </p>
      )}
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
              <StatTile label="Average rating" value={data.stats.count ? `${data.stats.average} ★` : "—"} sub={`${data.stats.count} reviews`} icon={Star} />
              <StatTile label="Food" value={data.stats.food ? `${data.stats.food} ★` : "—"} icon={MessageSquareHeart} />
              <StatTile label="Service" value={data.stats.service ? `${data.stats.service} ★` : "—"} icon={MessageSquareHeart} />
              <StatTile label="Happy (4-5★)" value={String(data.stats.happy)} icon={Smile} tone="good" />
              <StatTile label="Unhappy (1-2★)" value={String(data.stats.unhappy)} icon={Frown} tone={data.stats.unhappy ? "warn" : undefined} />
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              <Panel title="Rating breakdown">
                <BarList items={data.distribution} empty="No feedback yet." />
              </Panel>
              <Panel title="What guests said" className="lg:col-span-2" action={
                <div className="flex rounded-lg border border-border p-0.5">
                  {(["all", "happy", "unhappy"] as const).map((f) => (
                    <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cn("rounded-md px-2.5 py-0.5 text-[11px] font-medium capitalize", filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>{f}</button>
                  ))}
                </div>
              }>
                {!items.length ? (
                  <EmptyState icon={MessageSquareHeart} title="No feedback here yet" text="After an order is completed, guests can rate the food and service from their order page." />
                ) : (
                  <ul className="divide-y divide-border/60">
                    {items.map((f) => (
                      <li key={f.id} className="py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Stars value={f.rating} />
                          <span className="text-sm font-medium">{f.customerName || "Guest"}</span>
                          <span className="text-xs text-muted-foreground">{f.orderNumber ? `Order #${f.orderNumber}` : ""}{f.tableName ? ` · ${f.tableName}` : ""} · {new Date(f.createdAt).toLocaleDateString()}</span>
                          {f.customerPhone && (
                            <a href={`/inbox`} className="ml-auto inline-flex items-center gap-1 text-xs text-primary hover:underline">Reply on WhatsApp <ExternalLink className="size-3" /></a>
                          )}
                        </div>
                        {(f.foodRating || f.serviceRating) && <p className="mt-1 text-[11px] text-muted-foreground">{f.foodRating ? `Food ${f.foodRating}★` : ""}{f.foodRating && f.serviceRating ? " · " : ""}{f.serviceRating ? `Service ${f.serviceRating}★` : ""}</p>}
                        {f.comment && <p className="mt-1 text-sm">{f.comment}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </>
        )}
      </LoadState>
    </div>
  );
}
