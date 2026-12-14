"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, FileText, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

interface MyPayment {
  id: string;
  invoiceNo: string;
  planName: string;
  provider: string;
  amountPaise: number;
  originalPaise: number;
  discountPaise: number;
  promoCode: string | null;
  status: "paid" | "created" | "failed";
  method: string | null;
  paymentId: string | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
}

const STATUS = {
  paid: { text: "Success", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  created: { text: "In process", cls: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  failed: { text: "Failed", cls: "bg-rose-500/10 text-rose-700 dark:text-rose-400" },
} as const;
const METHOD: Record<string, string> = { card: "Card", upi: "UPI", netbanking: "Net banking", wallet: "Wallet", emi: "EMI", paylater: "Pay later", cash: "Cash" };
const methodText = (p: MyPayment) => (p.provider === "free" ? "Promo code" : p.provider === "manual" ? `${p.method ? METHOD[p.method] ?? p.method : "Offline"} (offline)` : p.method ? METHOD[p.method] ?? p.method : "—");
const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const invoiceUrl = (id: string, download = false) => `/api/billing/payments/${id}/invoice${download ? "?download=1" : ""}`;

/** The signed-in account's subscription payments, each with an invoice PDF from SAP DigiTech Solutions. */
export function PaymentHistory() {
  const [items, setItems] = useState<MyPayment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/billing/payments", { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.success) throw new Error(body?.message || "Could not load your payments.");
      setItems(body.data.items as MyPayment[]);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="rounded-xl border border-border/70 bg-card" aria-labelledby="payment-history-title">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
        <div>
          <h3 id="payment-history-title" className="text-sm font-semibold">Payments &amp; invoices</h3>
          <p className="text-[12px] text-muted-foreground">Every payment for your subscription. Open or download the invoice for any of them.</p>
        </div>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-[12px]" onClick={() => void load()} disabled={loading} aria-label="Refresh payments">
          <RefreshCw className={cn("size-3.5", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      {error ? (
        <p className="m-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>
      ) : loading && !items ? (
        <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted/60" />)}</div>
      ) : !items?.length ? (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
          <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground"><FileText className="size-4" /></span>
          <p className="text-[13px] font-medium">No online payments yet</p>
          <p className="max-w-sm text-[12px] text-muted-foreground">Payments you make here appear with their invoice. For payments made directly to our team, ask billing for an invoice.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="bg-muted/50 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Date</th>
                <th className="px-3 py-2">Invoice no.</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Method</th>
                <th className="px-4 py-2 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {items.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-[12px]">{fmt(p.paidAt ?? p.createdAt)}</td>
                  <td className="px-3 py-2.5 font-mono text-[11.5px]">{p.invoiceNo}</td>
                  <td className="px-3 py-2.5">{p.planName}</td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium tabular-nums">{formatPaise(p.amountPaise)}</p>
                    {p.discountPaise > 0 && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{p.promoCode ? `${p.promoCode} ` : ""}−{formatPaise(p.discountPaise)}</p>}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cn("inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", STATUS[p.status].cls)}>{STATUS[p.status].text}</span>
                    {p.failureReason && <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-rose-600 dark:text-rose-400" title={p.failureReason}>{p.failureReason}</p>}
                  </td>
                  <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{methodText(p)}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <a href={invoiceUrl(p.id)} target="_blank" rel="noopener noreferrer" className="inline-flex h-7 items-center gap-1 rounded-md border border-border/70 px-2 text-[11px] font-medium hover:bg-accent" title={p.status === "paid" ? "View invoice" : "View transaction record"}>
                        <Eye className="size-3.5" /> View
                      </a>
                      <a href={invoiceUrl(p.id, true)} download className="inline-flex size-7 items-center justify-center rounded-md border border-border/70 hover:bg-accent" aria-label={`Download invoice ${p.invoiceNo}`} title="Download PDF">
                        <Download className="size-3.5" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
