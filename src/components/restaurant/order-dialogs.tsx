'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Ban, Loader2, Minus, Plus, Printer, Receipt, Search, Undo2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { canMoveOrder, nextOrderStatus, ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_METHODS, type OrderStatus, type PaymentMethod } from '@/lib/restaurant/constants';
import { computeTotals } from '@/lib/restaurant/pricing';
import { DietMark, inputCls, money, OrderStatusBadge, PaymentBadge, rApi, selectCls } from './shared';
import type { MenuData, Order, Settings, TableRow } from './types';

const ADVANCE_LABEL: Partial<Record<OrderStatus, string>> = { accepted: 'Accept', preparing: 'Start preparing', ready: 'Mark ready', served: 'Mark served', completed: 'Complete' };

export function advanceLabel(status: string): string | null {
  const next = nextOrderStatus(status);
  return next ? ADVANCE_LABEL[next] ?? ORDER_STATUS_LABEL[next] : null;
}

export async function moveOrder(order: Pick<Order, 'id'>, status: OrderStatus, cancelReason?: string | null): Promise<Order> {
  return rApi<Order>(`/orders/${order.id}/status`, { method: 'PATCH', json: { status, cancelReason: cancelReason ?? null } });
}

/** Printable bill in a new window. */
export function printBill(order: Order, restaurantName: string, currency: string) {
  const w = window.open('', '_blank', 'width=420,height=640');
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
  const row = (l: string, r: string, bold = false) => `<tr${bold ? ' style="font-weight:700"' : ''}><td>${l}</td><td style="text-align:right">${r}</td></tr>`;
  w.document.write(`<!doctype html><html><head><title>Bill #${order.orderNumber}</title>
    <style>body{font-family:ui-monospace,monospace;font-size:13px;padding:18px;color:#111}h1{font-size:16px;text-align:center;margin:0 0 4px}
    p{text-align:center;margin:0 0 10px;color:#444}table{width:100%;border-collapse:collapse}td{padding:3px 0;vertical-align:top}
    hr{border:0;border-top:1px dashed #999;margin:8px 0}</style></head><body>
    <h1>${esc(restaurantName)}</h1><p>Bill #${order.orderNumber} · ${esc(order.tableName ?? (order.orderType === 'takeaway' ? 'Takeaway' : 'Counter'))}<br/>${new Date(order.createdAt).toLocaleString()}</p><hr/>
    <table>${order.items.map((i) => row(`${i.quantity} × ${esc(i.name)}`, money(i.lineTotal, currency))).join('')}</table><hr/>
    <table>${row('Subtotal', money(order.subtotal, currency))}${order.serviceCharge ? row('Service charge', money(order.serviceCharge, currency)) : ''}${order.taxAmount ? row('Tax', money(order.taxAmount, currency)) : ''}${order.discount ? row('Discount', `−${money(order.discount, currency)}`) : ''}${row('Total', money(order.total, currency), true)}${order.amountPaid ? row('Paid', money(order.amountPaid, currency)) : ''}${order.balance ? row('Balance due', money(order.balance, currency), true) : ''}</table>
    <hr/><p>Thank you! Visit again.</p><script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

export function OrderDetailDialog({ order, currency, restaurantName, onClose, onChanged }: { order: Order | null; currency: string; restaurantName?: string; onClose: () => void; onChanged: (o: Order) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [discount, setDiscount] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!order) return;
    setAmount(order.balance ? String(order.balance) : '');
    setDiscount(order.discount ? String(order.discount) : '');
    setReference('');
    setCancelling(false);
    setReason('');
  }, [order]);

  if (!order) return null;
  const next = nextOrderStatus(order.status);
  const closed = order.status === 'completed' || order.status === 'cancelled';

  const run = async (key: string, fn: () => Promise<Order>, ok?: string) => {
    setBusy(key);
    try {
      const o = await fn();
      onChanged(o);
      if (ok) toast.success(ok);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <div className="flex items-start justify-between gap-3 pr-6">
          <div>
            <DialogTitle className="text-base">Order #{order.orderNumber}</DialogTitle>
            <DialogDescription className="text-xs">
              {order.tableName ?? (order.orderType === 'takeaway' ? 'Takeaway' : 'Counter')} · {new Date(order.createdAt).toLocaleString()} · {order.source === 'qr' ? 'Table QR' : 'Staff'}
            </DialogDescription>
          </div>
          <div className="flex flex-col items-end gap-1"><OrderStatusBadge status={order.status} /><PaymentBadge status={order.paymentStatus} /></div>
        </div>

        {(order.customerName || order.customerPhone) && (
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs">{order.customerName || 'Guest'}{order.customerPhone ? ` · +${order.customerPhone}` : ''}</p>
        )}

        <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-start gap-2 px-3 py-2 text-sm">
              <DietMark diet={i.dietType} className="mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{i.quantity} × {i.name}</span>
                {i.notes && <span className="block text-xs text-amber-600 dark:text-amber-400">“{i.notes}”</span>}
              </span>
              <span className="tabular-nums">{money(i.lineTotal, currency)}</span>
            </li>
          ))}
        </ul>
        {order.notes && <p className="text-xs text-muted-foreground">Note: {order.notes}</p>}

        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{money(order.subtotal, currency)}</dd></div>
          {order.serviceCharge > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Service charge</dt><dd className="tabular-nums">{money(order.serviceCharge, currency)}</dd></div>}
          {order.taxAmount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Tax</dt><dd className="tabular-nums">{money(order.taxAmount, currency)}</dd></div>}
          {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd className="tabular-nums">−{money(order.discount, currency)}</dd></div>}
          <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(order.total, currency)}</dd></div>
          <div className="flex justify-between text-xs"><dt className="text-muted-foreground">Paid</dt><dd className="tabular-nums">{money(order.amountPaid, currency)}</dd></div>
          {order.balance > 0 && <div className="flex justify-between text-xs font-semibold text-red-600 dark:text-red-400"><dt>Balance due</dt><dd className="tabular-nums">{money(order.balance, currency)}</dd></div>}
        </dl>

        {order.payments.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold">Payments</p>
            <ul className="space-y-1">
              {order.payments.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-xs">
                  <span className={p.status === 'refunded' ? 'line-through text-muted-foreground' : ''}>{money(p.amount, currency)} · {PAYMENT_METHOD_LABEL[p.method as PaymentMethod] ?? p.method}{p.reference ? ` · ${p.reference}` : ''}</span>
                  <span className="text-muted-foreground">{new Date(p.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                  {p.status === 'completed' && (
                    <button className="ml-auto inline-flex items-center gap-1 text-muted-foreground hover:text-foreground" disabled={busy !== null} onClick={() => run(`refund-${p.id}`, () => rApi<Order>(`/orders/${order.id}/payments/${p.id}/refund`, { method: 'POST' }), 'Payment marked refunded')}>
                      <Undo2 className="size-3" /> Refund
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {order.status !== 'cancelled' && order.balance > 0 && (
          <div className="space-y-2 rounded-lg border border-border/70 p-3">
            <p className="text-xs font-semibold">Record payment</p>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Input className={inputCls} type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount" />
              <select className={selectCls} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} aria-label="Method">
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABEL[m]}</option>)}
              </select>
            </div>
            <Input className={inputCls} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Reference (UPI txn id, card last 4…) optional" maxLength={120} />
            <Button size="sm" className="w-full" disabled={busy !== null || !(Number(amount) > 0)} onClick={() => run('pay', () => rApi<Order>(`/orders/${order.id}/payments`, { method: 'POST', json: { amount: Number(amount), method, reference: reference || null } }), 'Payment recorded')}>
              {busy === 'pay' ? <Loader2 className="size-3.5 animate-spin" /> : <Receipt className="size-3.5" />} Record {amount ? money(Number(amount), currency) : 'payment'}
            </Button>
          </div>
        )}

        {order.status !== 'cancelled' && (
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Label className="text-xs">Discount ({currency})</Label>
              <Input className={inputCls} type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <Button size="sm" variant="outline" disabled={busy !== null || Number(discount || 0) === order.discount} onClick={() => run('discount', () => rApi<Order>(`/orders/${order.id}/discount`, { method: 'PATCH', json: { discount: Number(discount || 0) } }), 'Discount applied')}>Apply</Button>
          </div>
        )}

        {cancelling ? (
          <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <Label className="text-xs">Reason (shared with the guest)</Label>
            <Input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Item unavailable" maxLength={300} />
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" disabled={busy !== null} onClick={() => run('cancel', () => moveOrder(order, 'cancelled', reason), 'Order cancelled')}>Cancel order</Button>
              <Button size="sm" variant="ghost" onClick={() => setCancelling(false)}>Keep</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {next && (
              <Button size="sm" disabled={busy !== null} onClick={() => run('next', () => moveOrder(order, next), `Order #${order.orderNumber}: ${ORDER_STATUS_LABEL[next]}`)}>
                {busy === 'next' && <Loader2 className="size-3.5 animate-spin" />} {advanceLabel(order.status)}
              </Button>
            )}
            {canMoveOrder(order.status, 'completed') && next !== 'completed' && (
              <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => run('complete', () => moveOrder(order, 'completed'), 'Order completed')}>Complete</Button>
            )}
            <Button size="sm" variant="outline" onClick={() => printBill(order, restaurantName ?? 'Restaurant', currency)}><Printer className="size-3.5" /> Print bill</Button>
            {!closed && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setCancelling(true)}><Ban className="size-3.5" /> Cancel</Button>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Staff takes an order for a table, the counter or takeaway. */
export function NewOrderDialog({ open, onClose, onCreated, settings, defaultTableId }: { open: boolean; onClose: () => void; onCreated: (o: Order) => void; settings: Settings | null; defaultTableId?: string | null }) {
  const [menu, setMenu] = useState<MenuData | null>(null);
  const [tables, setTables] = useState<TableRow[]>([]);
  const [tableId, setTableId] = useState<string>('');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [qty, setQty] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const currency = settings?.currency ?? 'INR';

  useEffect(() => {
    if (!open) return;
    setQty({});
    setSearch('');
    setName('');
    setPhone('');
    setNotes('');
    setTableId(defaultTableId ?? '');
    setOrderType('dine_in');
    Promise.all([rApi<MenuData>('/menu'), rApi<TableRow[]>('/tables')])
      .then(([m, t]) => { setMenu(m); setTables(t.filter((x) => x.isActive)); })
      .catch((e) => toast.error(e instanceof Error ? e.message : 'Failed to load the menu'));
  }, [open, defaultTableId]);

  const items = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (menu?.items ?? []).filter((i) => i.isAvailable && (!s || i.name.toLowerCase().includes(s)));
  }, [menu, search]);
  const lines = (menu?.items ?? []).filter((i) => (qty[i.id] ?? 0) > 0).map((i) => ({ ...i, quantity: qty[i.id] }));
  const totals = computeTotals(lines.map((l) => ({ unitPrice: l.price, quantity: l.quantity })), { taxPercent: settings?.taxPercent, serviceChargePercent: settings?.serviceChargePercent });
  const bump = (id: string, d: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(50, (q[id] ?? 0) + d)) }));

  const submit = async () => {
    setSaving(true);
    try {
      const o = await rApi<Order>('/orders', {
        method: 'POST',
        json: { tableId: orderType === 'dine_in' && tableId ? tableId : null, orderType, items: lines.map((l) => ({ menuItemId: l.id, quantity: l.quantity })), customerName: name || null, customerPhone: phone || null, notes: notes || null },
      });
      toast.success(`Order #${o.orderNumber} created`);
      onCreated(o);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create the order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle className="text-base">New order</DialogTitle>
        <div className="grid gap-2 sm:grid-cols-3">
          <select className={selectCls} value={orderType} onChange={(e) => setOrderType(e.target.value as 'dine_in' | 'takeaway')} aria-label="Order type">
            <option value="dine_in">Dine-in</option>
            <option value="takeaway">Takeaway</option>
          </select>
          {orderType === 'dine_in' && (
            <select className={`${selectCls} sm:col-span-2`} value={tableId} onChange={(e) => setTableId(e.target.value)} aria-label="Table">
              <option value="">Counter (no table)</option>
              {tables.map((t) => <option key={t.id} value={t.id}>{t.name}{t.area ? ` · ${t.area}` : ''}{t.status !== 'available' ? ` (${t.status})` : ''}</option>)}
            </select>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-[1fr_15rem]">
          <div className="min-w-0">
            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input className={`${inputCls} pl-8`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes" />
            </div>
            <ul className="max-h-80 divide-y divide-border/60 overflow-y-auto rounded-lg border border-border/70">
              {!menu && <li className="p-6 text-center"><Loader2 className="mx-auto size-4 animate-spin text-muted-foreground" /></li>}
              {menu && !items.length && <li className="p-6 text-center text-xs text-muted-foreground">No available items. Add dishes in Menu Management.</li>}
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-2 px-3 py-2">
                  <DietMark diet={i.dietType} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm">{i.name}</span><span className="text-xs text-muted-foreground">{money(i.price, currency)}</span></span>
                  {(qty[i.id] ?? 0) > 0 ? (
                    <span className="flex items-center gap-1">
                      <Button size="icon-sm" variant="outline" onClick={() => bump(i.id, -1)} aria-label={`Remove one ${i.name}`}><Minus className="size-3" /></Button>
                      <span className="w-5 text-center text-sm tabular-nums">{qty[i.id]}</span>
                      <Button size="icon-sm" variant="outline" onClick={() => bump(i.id, 1)} aria-label={`Add one ${i.name}`}><Plus className="size-3" /></Button>
                    </span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => bump(i.id, 1)}>Add</Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <Input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Guest name (optional)" maxLength={120} />
            <Input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number (optional)" inputMode="tel" maxLength={20} />
            <Textarea className="min-h-16 text-[13px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Kitchen note (optional)" maxLength={500} />
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <p className="text-xs text-muted-foreground">{lines.reduce((s, l) => s + l.quantity, 0)} item(s)</p>
              <p className="text-lg font-bold tabular-nums">{money(totals.total, currency)}</p>
              {(totals.taxAmount > 0 || totals.serviceCharge > 0) && <p className="text-[11px] text-muted-foreground">incl. tax & service charge</p>}
            </div>
            <Button className="w-full" disabled={saving || !lines.length} onClick={submit}>{saving && <Loader2 className="size-3.5 animate-spin" />} Place order</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
