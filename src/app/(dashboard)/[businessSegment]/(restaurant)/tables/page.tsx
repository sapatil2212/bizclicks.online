"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { LayoutGrid, Loader2, Pencil, Plus, QrCode, Receipt, Rows3, Trash2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { NewOrderDialog } from "@/components/restaurant/order-dialogs";
import { EmptyState, LoadState, PageHeader, StatTile, inputCls, money, rApi, selectCls, useRestaurantData, useSettings } from "@/components/restaurant/shared";
import type { TableRow } from "@/components/restaurant/types";
import { TABLE_STATUS_LABEL, TABLE_STATUSES, type TableStatus } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  available: "border-emerald-500/40 bg-emerald-500/5",
  occupied: "border-amber-500/50 bg-amber-500/5",
  reserved: "border-sky-500/40 bg-sky-500/5",
  cleaning: "border-violet-500/40 bg-violet-500/5",
};
const DOT: Record<string, string> = { available: "bg-emerald-500", occupied: "bg-amber-500", reserved: "bg-sky-500", cleaning: "bg-violet-500" };

type Form = { name: string; area: string; seats: string; isActive: boolean };
const EMPTY: Form = { name: "", area: "", seats: "4", isActive: true };

export default function TablesPage() {
  const { data, error, loading, reload } = useRestaurantData<TableRow[]>("/tables", { kinds: ["table", "order"], pollMs: 30_000 });
  const settings = useSettings();
  const currency = settings?.currency ?? "INR";
  const [editing, setEditing] = useState<TableRow | "new" | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [bulk, setBulk] = useState(false);
  const [bulkForm, setBulkForm] = useState({ prefix: "Table", from: "1", to: "10", area: "", seats: "4" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<TableRow | null>(null);
  const [ordering, setOrdering] = useState<string | null>(null);

  const tables = data ?? [];
  const count = (s: string) => tables.filter((t) => t.isActive && t.status === s).length;

  const openEdit = (t: TableRow | "new") => {
    setEditing(t);
    setForm(t === "new" ? EMPTY : { name: t.name, area: t.area ?? "", seats: String(t.seats), isActive: t.isActive });
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const json = { name: form.name, area: form.area || null, seats: Number(form.seats) || 1, isActive: form.isActive, sortOrder: editing === "new" ? tables.length + 1 : editing.sortOrder };
      if (editing === "new") await rApi("/tables", { method: "POST", json });
      else await rApi(`/tables/${editing.id}`, { method: "PATCH", json });
      toast.success(editing === "new" ? "Table added" : "Table saved");
      setEditing(null);
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const saveBulk = async () => {
    setSaving(true);
    try {
      const r = await rApi<{ created: number; skipped: number }>("/tables/bulk", { method: "POST", json: { prefix: bulkForm.prefix, from: Number(bulkForm.from), to: Number(bulkForm.to), area: bulkForm.area || null, seats: Number(bulkForm.seats) || 4 } });
      toast.success(`${r.created} table(s) added${r.skipped ? `, ${r.skipped} already existed` : ""}`);
      setBulk(false);
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (t: TableRow, status: TableStatus) => {
    try {
      await rApi(`/tables/${t.id}/status`, { method: "PATCH", json: { status } });
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tables"
        subtitle="Every table gets its own QR code. Guests scan it to see the menu and order."
        actions={
          <>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setBulk(true)}><Rows3 className="size-3.5" /> Add many</Button>
            <Button size="sm" className="gap-1.5" onClick={() => openEdit("new")}><Plus className="size-3.5" /> Add table</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatTile label="Available" value={String(count("available"))} icon={LayoutGrid} tone="good" />
        <StatTile label="Occupied" value={String(count("occupied"))} icon={Users} tone="warn" />
        <StatTile label="Reserved" value={String(count("reserved"))} icon={LayoutGrid} />
        <StatTile label="Cleaning" value={String(count("cleaning"))} icon={LayoutGrid} />
      </div>
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {!tables.length ? (
          <EmptyState icon={LayoutGrid} title="No tables yet" text="Add your tables, then print their QR codes from the QR Codes page." action={<Button size="sm" onClick={() => setBulk(true)}><Rows3 className="size-3.5" /> Add tables</Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {tables.map((t) => (
              <article key={t.id} className={cn("rounded-2xl border p-3.5", t.isActive ? TONE[t.status] ?? "border-border/70" : "border-dashed border-border opacity-60")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold">{t.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{t.area ? `${t.area} · ` : ""}{t.seats} seats{t.isActive ? "" : " · hidden"}</p>
                  </div>
                  <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", DOT[t.status] ?? "bg-muted")} aria-hidden />
                </div>
                <select className={`${selectCls} mt-2 h-7 w-full text-xs`} value={t.status} onChange={(e) => setStatus(t, e.target.value as TableStatus)} aria-label={`Status of ${t.name}`}>
                  {TABLE_STATUSES.map((s) => <option key={s} value={s}>{TABLE_STATUS_LABEL[s]}</option>)}
                </select>
                {t.activeOrders > 0 ? (
                  <Link href="/restaurant/orders" className="mt-2 flex items-center justify-between rounded-lg bg-background/70 px-2 py-1.5 text-xs hover:text-primary">
                    <span className="flex items-center gap-1"><Receipt className="size-3" /> {t.activeOrders} active</span>
                    <span className="font-semibold tabular-nums">{money(t.openAmount, currency)}</span>
                  </Link>
                ) : (
                  <p className="mt-2 px-0.5 py-1.5 text-xs text-muted-foreground">No active orders</p>
                )}
                <div className="mt-2 flex items-center gap-1">
                  <Button size="sm" variant="outline" className="h-7 flex-1 px-2 text-xs" onClick={() => setOrdering(t.id)} disabled={!t.isActive}>Order</Button>
                  <Button size="icon-sm" variant="ghost" render={<Link href="/restaurant/qr-codes" />} aria-label={`QR code for ${t.name}`}><QrCode className="size-3.5" /></Button>
                  <Button size="icon-sm" variant="ghost" onClick={() => openEdit(t)} aria-label={`Edit ${t.name}`}><Pencil className="size-3.5" /></Button>
                  <Button size="icon-sm" variant="ghost" onClick={() => setDeleting(t)} aria-label={`Delete ${t.name}`}><Trash2 className="size-3.5" /></Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </LoadState>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogTitle className="text-base">{editing === "new" ? "Add table" : "Edit table"}</DialogTitle>
          <div className="space-y-3">
            <div><Label className="text-xs">Name</Label><Input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Table 5, Patio 2" maxLength={60} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-xs">Area (optional)</Label><Input className={inputCls} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="Indoor, Rooftop…" maxLength={60} /></div>
              <div><Label className="text-xs">Seats</Label><Input className={inputCls} type="number" min="1" max="100" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} /></div>
            </div>
            <label className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-sm">In use (QR code works) <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} /></label>
            <Button className="w-full" disabled={saving || !form.name.trim()} onClick={save}>{saving && <Loader2 className="size-3.5 animate-spin" />} Save</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={bulk} onOpenChange={setBulk}>
        <DialogContent>
          <DialogTitle className="text-base">Add many tables</DialogTitle>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div><Label className="text-xs">Name prefix</Label><Input className={inputCls} value={bulkForm.prefix} onChange={(e) => setBulkForm({ ...bulkForm, prefix: e.target.value })} maxLength={40} /></div>
              <div><Label className="text-xs">From</Label><Input className={inputCls} type="number" min="1" value={bulkForm.from} onChange={(e) => setBulkForm({ ...bulkForm, from: e.target.value })} /></div>
              <div><Label className="text-xs">To</Label><Input className={inputCls} type="number" min="1" value={bulkForm.to} onChange={(e) => setBulkForm({ ...bulkForm, to: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-xs">Area (optional)</Label><Input className={inputCls} value={bulkForm.area} onChange={(e) => setBulkForm({ ...bulkForm, area: e.target.value })} maxLength={60} /></div>
              <div><Label className="text-xs">Seats each</Label><Input className={inputCls} type="number" min="1" value={bulkForm.seats} onChange={(e) => setBulkForm({ ...bulkForm, seats: e.target.value })} /></div>
            </div>
            <p className="text-xs text-muted-foreground">Creates “{bulkForm.prefix} {bulkForm.from}” to “{bulkForm.prefix} {bulkForm.to}”. Existing names are skipped.</p>
            <Button className="w-full" disabled={saving} onClick={saveBulk}>{saving && <Loader2 className="size-3.5 animate-spin" />} Add tables</Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        isOpen={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this table?"
        description="Its QR code stops working. Past orders keep the table name."
        details={deleting?.name}
        confirmText="Delete table"
        variant="destructive"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await rApi(`/tables/${deleting.id}`, { method: "DELETE" });
            toast.success("Table deleted");
            setDeleting(null);
            void reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Failed");
          }
        }}
      />
      <NewOrderDialog open={ordering !== null} defaultTableId={ordering} onClose={() => setOrdering(null)} onCreated={() => void reload()} settings={settings} />
    </div>
  );
}
