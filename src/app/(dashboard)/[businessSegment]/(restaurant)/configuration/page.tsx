"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LoadState, PageHeader, Panel, inputCls, rApi, useRestaurantData } from "@/components/restaurant/shared";
import type { Settings } from "@/components/restaurant/types";
import { PAYMENT_METHOD_LABEL, PAYMENT_METHODS, type PaymentMethod } from "@/lib/restaurant/constants";
import { computeTotals, formatMoney } from "@/lib/restaurant/pricing";
import { cn } from "@/lib/utils";

type Form = {
  currency: string;
  taxPercent: string;
  serviceChargePercent: string;
  orderingEnabled: boolean;
  requireCustomerPhone: boolean;
  autoAcceptOrders: boolean;
  paymentMethods: PaymentMethod[];
  upiId: string;
  upiPayeeName: string;
  googleReviewUrl: string;
  welcomeMessage: string;
  feedbackEnabled: boolean;
};

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-lg border border-border/70 px-3 py-2.5">
      <span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

export default function RestaurantSettingsPage() {
  const { data, error, loading, reload } = useRestaurantData<Settings>("/settings", { kinds: ["settings"], pollMs: 600_000 });
  const [f, setF] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setF({
      currency: data.currency,
      taxPercent: String(data.taxPercent),
      serviceChargePercent: String(data.serviceChargePercent),
      orderingEnabled: data.orderingEnabled,
      requireCustomerPhone: data.requireCustomerPhone,
      autoAcceptOrders: data.autoAcceptOrders,
      paymentMethods: data.paymentMethods,
      upiId: data.upiId ?? "",
      upiPayeeName: data.upiPayeeName ?? "",
      googleReviewUrl: data.googleReviewUrl ?? "",
      welcomeMessage: data.welcomeMessage ?? "",
      feedbackEnabled: data.feedbackEnabled,
    });
  }, [data]);

  const save = async () => {
    if (!f) return;
    setSaving(true);
    try {
      await rApi("/settings", {
        method: "PUT",
        json: {
          ...f,
          taxPercent: Number(f.taxPercent) || 0,
          serviceChargePercent: Number(f.serviceChargePercent) || 0,
          upiId: f.upiId || null,
          upiPayeeName: f.upiPayeeName || null,
          googleReviewUrl: f.googleReviewUrl || null,
          welcomeMessage: f.welcomeMessage || null,
        },
      });
      toast.success("Settings saved");
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const sample = f ? computeTotals([{ unitPrice: 1000, quantity: 1 }], { taxPercent: Number(f.taxPercent) || 0, serviceChargePercent: Number(f.serviceChargePercent) || 0 }) : null;
  const toggleMethod = (m: PaymentMethod) => f && setF({ ...f, paymentMethods: f.paymentMethods.includes(m) ? f.paymentMethods.filter((x) => x !== m) : [...f.paymentMethods, m] });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Restaurant Settings"
        subtitle="QR ordering, taxes, payments and feedback. Name, address and hours live in Restaurant Setup."
        actions={<Button size="sm" onClick={save} disabled={saving || !f || !f.paymentMethods.length} className="gap-1.5">{saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save</Button>}
      />
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {f && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="QR ordering">
              <div className="space-y-2.5">
                <Toggle label="Accept orders from tables" hint="Off: guests can still browse the menu and call staff, but not order." checked={f.orderingEnabled} onChange={(v) => setF({ ...f, orderingEnabled: v })} />
                <Toggle label="Auto-accept new orders" hint="Skip the “New” step; orders go straight to the kitchen." checked={f.autoAcceptOrders} onChange={(v) => setF({ ...f, autoAcceptOrders: v })} />
                <Toggle label="Ask for the guest's mobile number" hint="Required to place an order; used for WhatsApp order updates." checked={f.requireCustomerPhone} onChange={(v) => setF({ ...f, requireCustomerPhone: v })} />
                <div>
                  <Label className="text-xs">Welcome note on the menu (optional)</Label>
                  <Textarea className="min-h-16 text-[13px]" value={f.welcomeMessage} onChange={(e) => setF({ ...f, welcomeMessage: e.target.value })} maxLength={500} placeholder="e.g. Free Wi-Fi: CafeGuest · Kitchen closes at 11 pm" />
                </div>
              </div>
            </Panel>

            <Panel title="Taxes & charges">
              <div className="grid grid-cols-3 gap-2">
                <div><Label className="text-xs">Currency</Label><Input className={inputCls} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase().slice(0, 3) })} maxLength={3} /></div>
                <div><Label className="text-xs">Tax / GST %</Label><Input className={inputCls} type="number" min="0" max="100" step="0.01" value={f.taxPercent} onChange={(e) => setF({ ...f, taxPercent: e.target.value })} /></div>
                <div><Label className="text-xs">Service charge %</Label><Input className={inputCls} type="number" min="0" max="100" step="0.01" value={f.serviceChargePercent} onChange={(e) => setF({ ...f, serviceChargePercent: e.target.value })} /></div>
              </div>
              {sample && (
                <p className="mt-3 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">
                  A {formatMoney(1000, f.currency)} order: service charge {formatMoney(sample.serviceCharge, f.currency)}, tax {formatMoney(sample.taxAmount, f.currency)}, total <span className="font-semibold text-foreground">{formatMoney(sample.total, f.currency)}</span>. Tax is charged on the subtotal plus service charge. New prices apply to new orders only.
                </p>
              )}
            </Panel>

            <Panel title="Payments">
              <p className="mb-2 text-xs text-muted-foreground">How guests can pay (shown on their order page).</p>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((m) => (
                  <button key={m} onClick={() => toggleMethod(m)} aria-pressed={f.paymentMethods.includes(m)} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium", f.paymentMethods.includes(m) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-accent")}>{PAYMENT_METHOD_LABEL[m]}</button>
                ))}
              </div>
              {!f.paymentMethods.length && <p className="mt-1.5 text-xs text-destructive">Choose at least one.</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><Label className="text-xs">UPI ID</Label><Input className={inputCls} value={f.upiId} onChange={(e) => setF({ ...f, upiId: e.target.value })} placeholder="cafe@okhdfcbank" maxLength={120} /></div>
                <div><Label className="text-xs">UPI payee name</Label><Input className={inputCls} value={f.upiPayeeName} onChange={(e) => setF({ ...f, upiPayeeName: e.target.value })} placeholder="As registered with your bank" maxLength={120} /></div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">With UPI on, guests get a “Pay by UPI” button for their bill. UPI payments are confirmed by your staff in Payments; there is no automatic gateway confirmation.</p>
            </Panel>

            <Panel title="Feedback & reviews">
              <div className="space-y-2.5">
                <Toggle label="Ask guests for feedback" hint="Shown on the order page once the order is completed." checked={f.feedbackEnabled} onChange={(v) => setF({ ...f, feedbackEnabled: v })} />
                <div>
                  <Label className="text-xs">Google review link (optional)</Label>
                  <Input className={inputCls} value={f.googleReviewUrl} onChange={(e) => setF({ ...f, googleReviewUrl: e.target.value })} placeholder="https://g.page/r/…/review" maxLength={500} />
                  <p className="mt-1 text-[11px] text-muted-foreground">Guests who rate 4 or 5 stars are invited to post a Google review. Manage review campaigns in <Link href="/reviews" className="text-primary hover:underline">Reviews</Link>.</p>
                </div>
              </div>
            </Panel>
          </div>
        )}
      </LoadState>
    </div>
  );
}
