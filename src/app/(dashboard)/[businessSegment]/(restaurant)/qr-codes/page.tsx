"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Copy, Download, ExternalLink, Printer, QrCode, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { EmptyState, LoadState, PageHeader, rApi, useRestaurantData } from "@/components/restaurant/shared";
import { useAuth } from "@/hooks/use-auth";

interface QrRow { id: string; name: string; area: string | null; url: string; png: string; svg: string }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/** Opens a print sheet: one card per table, four per A4 page. */
function printCards(rows: QrRow[], restaurant: string) {
  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><title>Table QR codes</title><style>
    @page{size:A4;margin:12mm}body{font-family:system-ui,sans-serif;margin:0;color:#0f172a}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:10mm}
    .card{border:2px solid #10b981;border-radius:16px;padding:8mm;text-align:center;break-inside:avoid}
    .card h2{margin:0;font-size:20px}.card h3{margin:2mm 0 4mm;font-size:28px}
    .card img{width:62mm;height:62mm}.card p{margin:3mm 0 0;font-size:13px;color:#475569}
    </style></head><body><div class="grid">${rows
      .map((r) => `<div class="card"><h2>${esc(restaurant)}</h2><h3>${esc(r.name)}</h3><img src="${r.png}" alt=""/><p>Scan to see the menu, order &amp; call staff</p></div>`)
      .join("")}</div><script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

export default function QrCodesPage() {
  const { profile } = useAuth();
  const { data, error, loading, reload } = useRestaurantData<QrRow[]>("/qr-codes", { kinds: ["table"], pollMs: 600_000 });
  const [regenerating, setRegenerating] = useState<QrRow | null>(null);
  const rows = data ?? [];
  const restaurant = profile?.business_name || "Our restaurant";

  const download = (r: QrRow, kind: "png" | "svg") => {
    const a = document.createElement("a");
    a.href = kind === "png" ? r.png : URL.createObjectURL(new Blob([r.svg], { type: "image/svg+xml" }));
    a.download = `qr-${r.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${kind}`;
    a.click();
  };
  const copy = async (r: QrRow) => {
    try {
      await navigator.clipboard.writeText(r.url);
      toast.success("Link copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="QR Codes"
        subtitle="Print these and place one on each table. Guests scan to browse the menu, order, pay and call staff."
        actions={rows.length > 0 ? <Button size="sm" className="gap-1.5" onClick={() => printCards(rows, restaurant)}><Printer className="size-3.5" /> Print all</Button> : undefined}
      />
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {!rows.length ? (
          <EmptyState icon={QrCode} title="No tables in use" text="Add tables first; each gets its own QR code." action={<Button size="sm" render={<Link href="/restaurant/tables" />}>Go to Tables</Button>} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((r) => (
              <article key={r.id} className="flex flex-col items-center rounded-2xl border border-border/70 bg-card p-4 text-center">
                <p className="text-base font-bold">{r.name}</p>
                {r.area && <p className="text-[11px] text-muted-foreground">{r.area}</p>}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.png} alt={`QR code for ${r.name}`} className="my-3 size-40 rounded-lg border border-border bg-white p-1.5" />
                <p className="w-full truncate font-mono text-[10px] text-muted-foreground">{r.url}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => download(r, "png")}><Download className="size-3" /> PNG</Button>
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => download(r, "svg")}><Download className="size-3" /> SVG</Button>
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => printCards([r], restaurant)}><Printer className="size-3" /> Print</Button>
                </div>
                <div className="mt-1.5 flex flex-wrap justify-center gap-1.5">
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => copy(r)}><Copy className="size-3" /> Copy link</Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => window.open(r.url, "_blank")}><ExternalLink className="size-3" /> Open</Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setRegenerating(r)}><RefreshCw className="size-3" /> New code</Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </LoadState>
      <ConfirmationDialog
        isOpen={regenerating !== null}
        onOpenChange={(o) => !o && setRegenerating(null)}
        title="Create a new QR code?"
        description="The printed QR code for this table stops working. Print and place the new one."
        details={regenerating?.name}
        confirmText="Create new code"
        variant="destructive"
        icon="warning"
        onConfirm={async () => {
          if (!regenerating) return;
          try {
            await rApi(`/tables/${regenerating.id}/regenerate`, { method: "POST" });
            toast.success("New QR code created");
            setRegenerating(null);
            void reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Failed");
          }
        }}
      />
    </div>
  );
}
