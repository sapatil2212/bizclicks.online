"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CreditCard, Download, Eye, IndianRupee, Percent, Plug, Search, X } from "lucide-react";

import { ExportMenu } from "@/components/export/export-menu";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/campaigns/api";
import { formatPaise, planById } from "@/lib/billing/plans";
import { exportTable, fileDate, type ExportFormat } from "@/lib/export/table-export";
import { fmtDateTime, Pill, StatCard, useAdminApi } from "./shared";
import { Pager } from "./history-tab";

interface Row {
  id: string;
  receiptNo: string;
  email: string;
  name: string | null;
  business: string | null;
  phone: string | null;
  plan: string;
  provider: string;
  amountPaise: number;
  originalPaise: number;
  discountPaise: number;
  promoCode: string | null;
  orderId: string | null;
  paymentId: string | null;
  status: "created" | "paid" | "failed";
  method: string | null;
  failureReason: string | null;
  confirmedVia: string | null;
  paidAt: string | null;
  createdAt: string;
}
interface Payments {
  items: Row[];
  totals: { paid: number; revenuePaise: number; discountPaise: number };
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  razorpay: { configured: boolean; source: "dashboard" | "env" | null; mode: "live" | "test" | null; webhookSecretSet: boolean; webhookUrl: string; lastWebhook: { event: string; at: string } | null };
}

const STATUS = { paid: { tone: "green" as const, text: "Paid" }, created: { tone: "amber" as const, text: "Not completed" }, failed: { tone: "red" as const, text: "Failed" } };
const METHOD: Record<string, string> = { card: "Card", upi: "UPI", netbanking: "Net banking", wallet: "Wallet", emi: "EMI", paylater: "Pay later" };
const methodText = (p: Row) => (p.provider === "free" ? "Promo (free)" : p.method ? METHOD[p.method] ?? p.method : "—");
const rupees = (paise: number) => (paise / 100).toFixed(2);
const receiptUrl = (id: string, download = false) => `/api/super-admin/payments/${id}/receipt${download ? "?download=1" : ""}`;

/** Every transaction matching the current filters, for the export. */
async function fetchAll(base: URLSearchParams): Promise<Row[]> {
  const rows: Row[] = [];
  for (let page = 1; page <= 50; page++) {
    const q = new URLSearchParams(base);
    q.set("page", String(page));
    q.set("pageSize", "100");
    const { data } = await api<Payments>(`/api/super-admin/payments?${q}`);
    rows.push(...data.items);
    if (page >= data.pagination.totalPages) break;
  }
  return rows;
}

export function PaymentsTab() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  /** Filters without paging, shared by the list and the export. */
  const filters = useMemo(() => {
    const q = new URLSearchParams();
    if (status) q.set("status", status);
    if (debounced) q.set("search", debounced);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    return q;
  }, [status, debounced, from, to]);
  const query = useMemo(() => {
    const q = new URLSearchParams(filters);
    q.set("page", String(page));
    q.set("pageSize", "25");
    return q;
  }, [filters, page]);
  const { data, error, loading } = useAdminApi<Payments>(`/api/super-admin/payments?${query}`);
  const rz = data?.razorpay;

  const onExport = async (format: ExportFormat) => {
    const rows = await fetchAll(filters);
    if (!rows.length) throw new Error("No transactions match these filters.");
    const range = from || to ? `${from || "start"} to ${to || "today"}` : "All dates";
    await exportTable(
      {
        title: "ChatNexGen payment transactions",
        subtitle: `SAP DigiTech Solutions · ${range}${status ? ` · ${STATUS[status as Row["status"]].text}` : ""} · ${rows.length} transactions · amounts in INR`,
        fileName: `ChatNexGen-payments-${fileDate()}`,
        columns: [
          { header: "Receipt no.", width: 1.5 },
          { header: "Date (IST)", width: 1.4 },
          { header: "Customer", width: 1.6 },
          { header: "Email", width: 1.8 },
          { header: "Plan", width: 0.8 },
          { header: "Original", width: 0.8 },
          { header: "Discount", width: 0.8 },
          { header: "Amount", width: 0.8 },
          { header: "Status", width: 0.9 },
          { header: "Method", width: 0.8 },
          { header: "Razorpay payment ID", width: 1.6 },
          { header: "Razorpay order ID", width: 1.6 },
        ],
        rows: rows.map((p) => [
          p.receiptNo,
          fmtDateTime(p.paidAt ?? p.createdAt),
          [p.name, p.business].filter(Boolean).join(" · ") || "—",
          p.email,
          planById(p.plan)?.name ?? p.plan,
          rupees(p.originalPaise),
          p.discountPaise ? `${rupees(p.discountPaise)}${p.promoCode ? ` (${p.promoCode})` : ""}` : "0.00",
          rupees(p.amountPaise),
          STATUS[p.status].text,
          methodText(p),
          p.paymentId ?? "",
          p.orderId ?? "",
        ]),
      },
      format,
    );
  };

  return (
    <div className="space-y-4">
      {/* Razorpay setup (keys and webhook are managed in Integrations) */}
      {rz && (
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${rz.configured && rz.webhookSecretSet ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
          <div className="flex items-start gap-2.5">
            {rz.configured && rz.webhookSecretSet ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600 dark:text-emerald-400" /> : <AlertTriangle className="mt-0.5 size-4 text-amber-600 dark:text-amber-400" />}
            <div>
              <p className="text-sm font-semibold">
                Razorpay {rz.configured ? `connected · ${rz.mode === "live" ? "Live" : "Test mode"} · keys from ${rz.source === "dashboard" ? "dashboard" : ".env"}` : "not connected"}
                {rz.configured && !rz.webhookSecretSet && " · webhook secret missing"}
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {!rz.configured
                  ? "Signups and renewals cannot be paid until Razorpay keys are added."
                  : !rz.webhookSecretSet
                    ? "Payments work, but add a webhook secret so payments are confirmed even if the customer closes the page."
                    : `Signups and renewals pay online and activate automatically. Last webhook: ${rz.lastWebhook ? fmtDateTime(rz.lastWebhook.at) : "none yet"}.`}
              </p>
            </div>
          </div>
          <Link href="/super-admin/integrations" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/70 bg-card px-3 text-[12px] font-medium hover:bg-accent">
            <Plug className="size-3.5" /> {rz.configured && rz.webhookSecretSet ? "Manage keys & webhook" : "Set up Razorpay"}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
        <StatCard label="Paid transactions" value={data?.totals.paid ?? "—"} icon={CreditCard} />
        <StatCard label="Revenue collected" value={data ? formatPaise(data.totals.revenuePaise) : "—"} icon={IndianRupee} />
        <StatCard label="Promo discounts" value={data ? formatPaise(data.totals.discountPaise) : "—"} icon={Percent} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-border/70 bg-card p-1" role="tablist">
          {[{ id: "", label: "All" }, { id: "paid", label: "Paid" }, { id: "created", label: "Not completed" }, { id: "failed", label: "Failed" }].map((s) => (
            <button key={s.id || "all"} role="tab" aria-selected={status === s.id} onClick={() => { setStatus(s.id); setPage(1); }} className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${status === s.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}>{s.label}</button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Email, order or payment ID…" className="h-8 pl-8 pr-8 text-[13px] md:text-[13px]" aria-label="Search payments" />
          {search && <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear search"><X className="size-3.5" /></button>}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <label htmlFor="pay-from">From</label>
          <Input id="pay-from" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="h-8 w-[140px] text-[12px] md:text-[12px]" />
          <label htmlFor="pay-to">to</label>
          <Input id="pay-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="h-8 w-[140px] text-[12px] md:text-[12px]" />
          {(from || to) && <button onClick={() => { setFrom(""); setTo(""); setPage(1); }} className="rounded-md p-1 hover:bg-accent hover:text-foreground" aria-label="Clear dates"><X className="size-3.5" /></button>}
        </div>
        <div className="ml-auto">
          <ExportMenu onExport={onExport} disabled={!data?.pagination.total} label="Export transactions" />
        </div>
      </div>

      {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>}
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] table-fixed text-[13px]">
            <colgroup><col className="w-[14%]" /><col className="w-[22%]" /><col className="w-[13%]" /><col className="w-[11%]" /><col className="w-[26%]" /><col className="w-[14%]" /></colgroup>
            <thead className="border-b border-border bg-muted/50 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-2">When · receipt</th><th className="px-3 py-2">Customer · plan</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Details</th><th className="px-3 py-2 text-right">Document</th></tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {loading && !data ? (
                Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="h-8 animate-pulse rounded-lg bg-muted/70" /></td></tr>)
              ) : !data?.items.length ? (
                <tr><td colSpan={6} className="px-4 py-14 text-center text-[12px] text-muted-foreground">No payments yet.</td></tr>
              ) : (
                data.items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2 text-[12px]"><p>{fmtDateTime(p.paidAt ?? p.createdAt)}</p><p className="truncate font-mono text-[10.5px] text-muted-foreground">{p.receiptNo}</p></td>
                    <td className="px-3 py-2">
                      <p className="truncate font-medium">{p.name || p.email}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{[p.business, p.name ? p.email : null].filter(Boolean).join(" · ")}</p>
                      <p className="text-[11px] text-muted-foreground">{planById(p.plan)?.name ?? p.plan} plan{p.provider === "free" ? " · free with promo" : ""}</p>
                    </td>
                    <td className="px-3 py-2"><p className="font-medium tabular-nums">{formatPaise(p.amountPaise)}</p>{p.discountPaise > 0 && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{p.promoCode} −{formatPaise(p.discountPaise)}</p>}</td>
                    <td className="px-3 py-2"><Pill tone={STATUS[p.status].tone}>{STATUS[p.status].text}</Pill></td>
                    <td className="px-3 py-2 text-[11px] text-muted-foreground">
                      {p.paymentId && <p className="truncate font-mono">{p.paymentId}{p.method ? ` · ${p.method}` : ""}{p.confirmedVia ? ` · via ${p.confirmedVia}` : ""}</p>}
                      {p.orderId && <p className="truncate font-mono">{p.orderId}</p>}
                      {p.failureReason && <p className="truncate text-rose-600 dark:text-rose-400">{p.failureReason}</p>}
                      {!p.paymentId && !p.orderId && !p.failureReason && <p>{methodText(p)}</p>}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1">
                        <a href={receiptUrl(p.id)} target="_blank" rel="noopener noreferrer" className="inline-flex h-7 items-center gap-1 rounded-md border border-border/70 px-2 text-[11px] font-medium hover:bg-accent" title={p.status === "paid" ? "View receipt PDF" : "View transaction record PDF"}>
                          <Eye className="size-3.5" /> {p.status === "paid" ? "Receipt" : "Record"}
                        </a>
                        <a href={receiptUrl(p.id, true)} download className="inline-flex size-7 items-center justify-center rounded-md border border-border/70 hover:bg-accent" aria-label={`Download PDF ${p.receiptNo}`} title="Download PDF">
                          <Download className="size-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pager page={page} totalPages={data?.pagination.totalPages ?? 1} total={data?.pagination.total ?? 0} onPage={setPage} label="payments" />
      </div>
    </div>
  );
}
