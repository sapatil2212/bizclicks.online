'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Check, ChefHat, CircleCheckBig, ClipboardCheck, Loader2, MessageCircle, Plus, Receipt, Star, UtensilsCrossed, Wallet, XCircle } from 'lucide-react';

import { ORDER_STATUS_GUEST_LABEL, type OrderStatus } from '@/lib/restaurant/constants';
import { formatMoney } from '@/lib/restaurant/pricing';
import { cn } from '@/lib/utils';
import { CallStaff, GuestDiet, guestApi } from './table-menu';

interface Tracked {
  restaurant: { name: string; whatsappNumber: string | null; googleReviewUrl: string | null };
  currency: string;
  feedbackEnabled: boolean;
  feedbackGiven: boolean;
  tableToken: string | null;
  upiLink: string | null;
  order: {
    orderNumber: number;
    tableName: string | null;
    status: OrderStatus;
    paymentStatus: string;
    subtotal: number;
    taxAmount: number;
    serviceCharge: number;
    discount: number;
    total: number;
    amountPaid: number;
    balance: number;
    customerName: string | null;
    notes: string | null;
    cancelReason: string | null;
    createdAt: string;
    active: boolean;
    items: Array<{ name: string; dietType: string | null; unitPrice: number; quantity: number; lineTotal: number; notes: string | null }>;
  };
}

const STEPS: Array<{ status: OrderStatus[]; label: string; icon: typeof Check }> = [
  { status: ['placed'], label: 'Received', icon: ClipboardCheck },
  { status: ['accepted', 'preparing'], label: 'Preparing', icon: ChefHat },
  { status: ['ready'], label: 'Ready', icon: UtensilsCrossed },
  { status: ['served', 'completed'], label: 'Served', icon: CircleCheckBig },
];
const RANK: Record<OrderStatus, number> = { placed: 0, accepted: 1, preparing: 1, ready: 2, served: 3, completed: 3, cancelled: -1 };

function StarInput({ value, onChange, size = 'size-8' }: { value: number; onChange: (v: number) => void; size?: string }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <button key={s} type="button" onClick={() => onChange(s)} aria-label={`${s} star${s > 1 ? 's' : ''}`}>
          <Star className={cn(size, s <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
        </button>
      ))}
    </div>
  );
}

export function OrderTracker({ token }: { token: string }) {
  const [data, setData] = useState<Tracked | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [food, setFood] = useState(0);
  const [service, setService] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [thanks, setThanks] = useState<{ googleReviewUrl: string | null } | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await guestApi<Tracked>(`/orders/${token}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your order');
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!data?.order.active) return;
    const t = window.setInterval(
      () => { if (document.visibilityState === 'visible') void load(); },
      8_000,
    );
    return () => window.clearInterval(t);
  }, [load, data?.order.active]);

  const sendFeedback = async () => {
    if (!rating) return toast.error('Tap a star to rate your visit.');
    setSending(true);
    try {
      const r = await guestApi<{ googleReviewUrl: string | null }>(`/orders/${token}/feedback`, { method: 'POST', json: { rating, foodRating: food || null, serviceRating: service || null, comment: comment || null } });
      setThanks(r);
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not send feedback');
    } finally {
      setSending(false);
    }
  };

  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <Receipt className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 text-base font-semibold text-slate-900">Order not found</p>
          <p className="mt-1.5 text-sm text-slate-500">{error}</p>
        </div>
      </div>
    );
  }
  if (!data) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><Loader2 className="size-6 animate-spin text-emerald-600" /></div>;

  const o = data.order;
  const m = (n: number) => formatMoney(n, data.currency);
  const rank = RANK[o.status];
  const cancelled = o.status === 'cancelled';
  const waText = encodeURIComponent(`Hi! Please send me updates for order #${o.orderNumber}${o.tableName ? ` (${o.tableName})` : ''}.`);
  const canFeedback = data.feedbackEnabled && !data.feedbackGiven && !cancelled && (o.status === 'served' || o.status === 'completed');

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <header className="bg-gradient-to-br from-emerald-600 to-teal-600 px-4 pb-6 pt-6 text-white">
        <div className="mx-auto max-w-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm text-emerald-50">{data.restaurant.name}{o.tableName ? ` · ${o.tableName}` : ''}</p>
              <h1 className="mt-0.5 text-2xl font-bold">Order #{o.orderNumber}</h1>
            </div>
            {data.tableToken && <CallStaff tableToken={data.tableToken} trackingToken={token} />}
          </div>
          <p className="mt-2 text-base font-semibold">{ORDER_STATUS_GUEST_LABEL[o.status]}</p>
          {cancelled && o.cancelReason && <p className="mt-1 text-sm text-emerald-50">{o.cancelReason}</p>}
        </div>
      </header>

      <main className="mx-auto -mt-3 max-w-xl space-y-4 px-4">
        {cancelled ? (
          <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-white p-4 text-sm text-red-700"><XCircle className="size-6 shrink-0" /> This order was cancelled. Please ask the staff if you have questions.</div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <ol className="flex items-start justify-between">
              {STEPS.map((s, i) => {
                const done = rank >= i;
                const Icon = s.icon;
                return (
                  <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
                    {i > 0 && <span className={cn('absolute right-1/2 top-4 h-0.5 w-full', rank >= i ? 'bg-emerald-500' : 'bg-slate-200')} aria-hidden />}
                    <span className={cn('relative z-10 flex size-8 items-center justify-center rounded-full', done ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400', rank === i && o.active && 'ring-4 ring-emerald-100')}>
                      <Icon className="size-4" />
                    </span>
                    <span className={cn('mt-1.5 text-[11px] font-semibold', done ? 'text-slate-900' : 'text-slate-400')}>{s.label}</span>
                  </li>
                );
              })}
            </ol>
            {o.active && <p className="mt-3 text-center text-[11px] text-slate-400">This page updates by itself.</p>}
          </div>
        )}

        {data.restaurant.whatsappNumber && o.active && (
          <a href={`https://wa.me/${data.restaurant.whatsappNumber}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3 text-sm font-bold text-white shadow-sm">
            <MessageCircle className="size-5" /> Get updates on WhatsApp
          </a>
        )}

        {thanks ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 text-center">
            <p className="text-base font-bold">Thank you for your feedback!</p>
            {thanks.googleReviewUrl && (
              <>
                <p className="mt-1 text-sm text-slate-500">Glad you enjoyed it. Would you share it on Google? It really helps us.</p>
                <a href={thanks.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"><Star className="size-4 fill-amber-400 text-amber-400" /> Review us on Google</a>
              </>
            )}
          </div>
        ) : canFeedback ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-base font-bold">How was your meal?</p>
            <div className="mt-2"><StarInput value={rating} onChange={setRating} /></div>
            {rating > 0 && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Food</span><StarInput value={food} onChange={setFood} size="size-6" /></div>
                <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Service</span><StarInput value={service} onChange={setService} size="size-6" /></div>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={1000} placeholder="Tell us more (optional)" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[15px] outline-none focus:border-emerald-500" />
                <button onClick={sendFeedback} disabled={sending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white disabled:opacity-60">{sending && <Loader2 className="size-4 animate-spin" />} Send feedback</button>
              </div>
            )}
          </div>
        ) : null}

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="mb-2 text-sm font-bold">Your items</p>
          <ul className="divide-y divide-slate-100">
            {o.items.map((i, idx) => (
              <li key={idx} className="flex items-start gap-2 py-2 text-sm">
                {i.dietType && <span className="mt-0.5"><GuestDiet diet={i.dietType} /></span>}
                <span className="min-w-0 flex-1">{i.quantity} × {i.name}{i.notes && <span className="block text-xs text-slate-500">{i.notes}</span>}</span>
                <span className="tabular-nums">{m(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Item total</dt><dd className="tabular-nums">{m(o.subtotal)}</dd></div>
            {o.serviceCharge > 0 && <div className="flex justify-between"><dt className="text-slate-500">Service charge</dt><dd className="tabular-nums">{m(o.serviceCharge)}</dd></div>}
            {o.taxAmount > 0 && <div className="flex justify-between"><dt className="text-slate-500">Taxes</dt><dd className="tabular-nums">{m(o.taxAmount)}</dd></div>}
            {o.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd className="tabular-nums">−{m(o.discount)}</dd></div>}
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{m(o.total)}</dd></div>
            {o.amountPaid > 0 && <div className="flex justify-between text-xs"><dt className="text-slate-500">Paid</dt><dd className="tabular-nums">{m(o.amountPaid)}</dd></div>}
          </dl>
        </div>

        {!cancelled && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            {o.paymentStatus === 'paid' ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><Check className="size-5" /> Paid. Thank you!</p>
            ) : (
              <>
                <p className="flex items-center gap-2 text-sm font-bold"><Wallet className="size-4 text-emerald-600" /> Balance to pay: {m(o.balance)}</p>
                {data.upiLink ? (
                  <>
                    <a href={data.upiLink} className="mt-3 flex items-center justify-center rounded-xl bg-slate-900 py-3 text-sm font-bold text-white">Pay {m(o.balance)} by UPI</a>
                    <p className="mt-2 text-center text-[11px] text-slate-400">Opens your UPI app. Show the payment confirmation to the staff.</p>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Pay at the counter or ask for the bill when you are ready.</p>
                )}
              </>
            )}
          </div>
        )}

        {data.tableToken && (
          <Link href={`/dine/${data.tableToken}`} className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-600 bg-white py-3 text-sm font-bold text-emerald-700">
            <Plus className="size-4" /> Order more
          </Link>
        )}
        <p className="pt-2 text-center text-[11px] text-slate-400">Powered by ChatNexGen</p>
      </main>
    </div>
  );
}
