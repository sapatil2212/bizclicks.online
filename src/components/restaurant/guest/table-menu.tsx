'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { BellRing, ChevronRight, Droplets, HandPlatter, Leaf, Loader2, Minus, Plus, Receipt, Search, ShoppingBag, Sparkles, Star, UtensilsCrossed, X } from 'lucide-react';

import { REQUEST_TYPE_LABEL, type RequestType } from '@/lib/restaurant/constants';
import { computeTotals, formatMoney } from '@/lib/restaurant/pricing';
import { cn } from '@/lib/utils';

interface GuestItem { id: string; categoryId: string | null; name: string; description: string | null; price: number; imageUrl: string | null; dietType: string; isAvailable: boolean; isFeatured: boolean; prepMinutes: number | null }
interface GuestMenu {
  restaurant: { name: string; whatsappNumber: string | null };
  table: { name: string; area: string | null };
  settings: { currency: string; taxPercent: number; serviceChargePercent: number; orderingEnabled: boolean; requireCustomerPhone: boolean; paymentMethods: string[]; upiEnabled: boolean; feedbackEnabled: boolean; welcomeMessage: string | null };
  categories: Array<{ id: string; name: string; description: string | null }>;
  items: GuestItem[];
}
type Cart = Record<string, { qty: number; notes: string }>;
export interface MyOrder { trackingToken: string; orderNumber: number; at: string }

const cartKey = (t: string) => `dine:cart:${t}`;
export const ordersKey = (t: string) => `dine:orders:${t}`;
const guestKey = 'dine:guest';

export async function guestApi<T>(path: string, init?: { method?: string; json?: unknown }): Promise<T> {
  const res = await fetch(`/api/restaurant/public${path}`, {
    method: init?.method ?? 'GET',
    cache: 'no-store',
    headers: init?.json !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw new Error(body?.error?.details?.hint || body?.error?.details?.[0]?.message || body?.message || 'Something went wrong. Please try again.');
  return body.data as T;
}

export function GuestDiet({ diet }: { diet: string }) {
  const color = diet === 'nonveg' ? 'border-red-600 text-red-600' : diet === 'egg' ? 'border-amber-500 text-amber-500' : 'border-emerald-600 text-emerald-600';
  return <span className={cn('inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px]', color)} aria-label={diet === 'nonveg' ? 'Non-veg' : diet === 'egg' ? 'Contains egg' : 'Veg'}><span className="size-1.5 rounded-full bg-current" /></span>;
}

const REQUESTS: Array<{ type: RequestType; icon: typeof BellRing }> = [
  { type: 'waiter', icon: HandPlatter },
  { type: 'water', icon: Droplets },
  { type: 'bill', icon: Receipt },
  { type: 'cleaning', icon: Sparkles },
];

/** Staff call sheet, shared by the menu and the order page. */
export function CallStaff({ tableToken, trackingToken }: { tableToken: string; trackingToken?: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<RequestType | null>(null);
  const send = async (type: RequestType) => {
    setBusy(type);
    try {
      const r = await guestApi<{ duplicate: boolean }>(`/tables/${tableToken}/requests`, { method: 'POST', json: { type, trackingToken: trackingToken ?? null } });
      toast.success(r.duplicate ? 'Already on the way. Staff have your request.' : `${REQUEST_TYPE_LABEL[type]}: staff notified`);
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not reach the staff');
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm active:scale-95">
        <BellRing className="size-3.5 text-emerald-600" /> Call staff
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-base font-bold text-slate-900">How can we help?</p>
              <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-1 text-slate-500"><X className="size-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {REQUESTS.map(({ type, icon: Icon }) => (
                <button key={type} disabled={busy !== null} onClick={() => send(type)} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-4 text-sm font-semibold text-slate-800 active:bg-slate-50 disabled:opacity-60">
                  {busy === type ? <Loader2 className="size-6 animate-spin text-emerald-600" /> : <Icon className="size-6 text-emerald-600" />}
                  {type === 'bill' ? 'Ask for the bill' : REQUEST_TYPE_LABEL[type]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function TableMenu({ token }: { token: string }) {
  const router = useRouter();
  const [menu, setMenu] = useState<GuestMenu | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [myOrders, setMyOrders] = useState<MyOrder[]>([]);
  const [category, setCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const loaded = useRef(false);

  const load = useCallback(async () => {
    try {
      setMenu(await guestApi<GuestMenu>(`/tables/${token}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the menu');
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);
  // Menu availability can change while the guest browses.
  useEffect(() => {
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 60_000);
    return () => window.clearInterval(t);
  }, [load]);
  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(cartKey(token)) || '{}'));
      setMyOrders(JSON.parse(localStorage.getItem(ordersKey(token)) || '[]'));
      const g = JSON.parse(localStorage.getItem(guestKey) || '{}');
      setName(g.name ?? '');
      setPhone(g.phone ?? '');
    } catch { /* ignore bad storage */ }
    loaded.current = true;
  }, [token]);
  useEffect(() => { if (loaded.current) localStorage.setItem(cartKey(token), JSON.stringify(cart)); }, [cart, token]);

  const byId = useMemo(() => new Map((menu?.items ?? []).map((i) => [i.id, i])), [menu]);
  const currency = menu?.settings.currency ?? 'INR';
  const m = (n: number) => formatMoney(n, currency);
  const lines = Object.entries(cart).filter(([id, l]) => l.qty > 0 && byId.get(id)?.isAvailable).map(([id, l]) => ({ item: byId.get(id)!, ...l }));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const totals = computeTotals(lines.map((l) => ({ unitPrice: l.item.price, quantity: l.qty })), { taxPercent: menu?.settings.taxPercent, serviceChargePercent: menu?.settings.serviceChargePercent });

  const setQty = (id: string, qty: number) => setCart((c) => {
    const next = { ...c };
    if (qty <= 0) delete next[id];
    else next[id] = { qty: Math.min(50, qty), notes: c[id]?.notes ?? '' };
    return next;
  });

  const sections = useMemo(() => {
    if (!menu) return [];
    const s = search.trim().toLowerCase();
    const visible = menu.items.filter((i) => (!vegOnly || i.dietType === 'veg' || i.dietType === 'vegan') && (!s || i.name.toLowerCase().includes(s) || (i.description ?? '').toLowerCase().includes(s)));
    const cats = [...menu.categories, { id: '__none', name: 'More', description: null }];
    const out = cats
      .filter((c) => category === 'all' || c.id === category)
      .map((c) => ({ ...c, items: visible.filter((i) => (c.id === '__none' ? !i.categoryId : i.categoryId === c.id)) }))
      .filter((c) => c.items.length);
    const featured = visible.filter((i) => i.isFeatured && i.isAvailable);
    return category === 'all' && !s && featured.length ? [{ id: '__featured', name: "Chef's picks", description: null, items: featured }, ...out] : out;
  }, [menu, search, vegOnly, category]);

  const place = async () => {
    if (!menu || !lines.length) return;
    if (menu.settings.requireCustomerPhone && !phone.trim()) return toast.error('Please enter your mobile number.');
    setPlacing(true);
    try {
      const r = await guestApi<{ trackingToken: string; orderNumber: number }>(`/tables/${token}/orders`, {
        method: 'POST',
        json: { items: lines.map((l) => ({ menuItemId: l.item.id, quantity: l.qty, notes: l.notes || null })), customerName: name || null, customerPhone: phone || null, notes: notes || null },
      });
      const list = [{ trackingToken: r.trackingToken, orderNumber: r.orderNumber, at: new Date().toISOString() }, ...myOrders].slice(0, 10);
      localStorage.setItem(ordersKey(token), JSON.stringify(list));
      localStorage.setItem(guestKey, JSON.stringify({ name, phone }));
      localStorage.removeItem(cartKey(token));
      setCart({});
      router.push(`/dine/order/${r.trackingToken}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not place the order');
      void load();
    } finally {
      setPlacing(false);
    }
  };

  if (error && !menu) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <UtensilsCrossed className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 text-base font-semibold text-slate-900">Menu unavailable</p>
          <p className="mt-1.5 text-sm text-slate-500">{error}</p>
        </div>
      </div>
    );
  }
  if (!menu) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50"><Loader2 className="size-6 animate-spin text-emerald-600" /></div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28 text-slate-900">
      <header className="bg-gradient-to-br from-emerald-600 to-teal-600 px-4 pb-5 pt-6 text-white">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold">{menu.restaurant.name}</h1>
              <p className="mt-0.5 text-sm text-emerald-50">{menu.table.name}{menu.table.area ? ` · ${menu.table.area}` : ''}</p>
            </div>
            <CallStaff tableToken={token} trackingToken={myOrders[0]?.trackingToken} />
          </div>
          {menu.settings.welcomeMessage && <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-xs">{menu.settings.welcomeMessage}</p>}
          {!menu.settings.orderingEnabled && <p className="mt-3 rounded-xl bg-amber-400/90 px-3 py-2 text-xs font-medium text-amber-950">Ordering from the table is paused. Browse the menu and call staff to order.</p>}
          {myOrders.length > 0 && (
            <Link href={`/dine/order/${myOrders[0].trackingToken}`} className="mt-3 flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm">
              <span className="flex items-center gap-2"><Receipt className="size-4" /> Your order #{myOrders[0].orderNumber}{myOrders.length > 1 ? ` (+${myOrders.length - 1} more)` : ''}</span>
              <span className="flex items-center text-xs">Track <ChevronRight className="size-4" /></span>
            </Link>
          )}
        </div>
      </header>

      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-2xl px-4 pt-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the menu" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-[15px] outline-none focus:border-emerald-500" />
            </div>
            <button onClick={() => setVegOnly(!vegOnly)} aria-pressed={vegOnly} className={cn('flex items-center gap-1 rounded-xl border px-3 text-xs font-semibold', vegOnly ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600')}>
              <Leaf className="size-3.5" /> Veg
            </button>
          </div>
          <nav className="-mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
            {[{ id: 'all', name: 'All' }, ...menu.categories].map((c) => (
              <button key={c.id} onClick={() => setCategory(c.id)} className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold', category === c.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600')}>{c.name}</button>
            ))}
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-5">
        {!sections.length && <p className="py-16 text-center text-sm text-slate-500">{menu.items.length ? 'Nothing matches your search.' : 'The menu is being prepared. Please call staff to order.'}</p>}
        {sections.map((s) => (
          <section key={s.id}>
            <h2 className="flex items-center gap-1.5 text-base font-bold">{s.id === '__featured' && <Star className="size-4 fill-amber-400 text-amber-400" />}{s.name}</h2>
            {s.description && <p className="text-xs text-slate-500">{s.description}</p>}
            <ul className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {s.items.map((i) => {
                const qty = cart[i.id]?.qty ?? 0;
                return (
                  <li key={i.id} className={cn('flex gap-3 p-3.5', !i.isAvailable && 'opacity-50')}>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold leading-snug"><GuestDiet diet={i.dietType} />{i.name}</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-800">{m(i.price)}</p>
                      {i.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{i.description}</p>}
                      {i.prepMinutes ? <p className="mt-1 text-[11px] text-slate-400">~{i.prepMinutes} min</p> : null}
                    </div>
                    <div className="flex w-24 shrink-0 flex-col items-center">
                      {i.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.imageUrl} alt="" loading="lazy" className="mb-[-14px] size-24 rounded-xl object-cover" />
                      )}
                      {!i.isAvailable ? (
                        <span className="relative mt-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">Sold out</span>
                      ) : !menu.settings.orderingEnabled ? null : qty > 0 ? (
                        <span className="relative flex h-9 items-center overflow-hidden rounded-lg border border-emerald-600 bg-white text-emerald-700 shadow-sm">
                          <button onClick={() => setQty(i.id, qty - 1)} className="px-2.5" aria-label={`Remove one ${i.name}`}><Minus className="size-4" /></button>
                          <span className="w-6 text-center text-sm font-bold tabular-nums">{qty}</span>
                          <button onClick={() => setQty(i.id, qty + 1)} className="px-2.5" aria-label={`Add one ${i.name}`}><Plus className="size-4" /></button>
                        </span>
                      ) : (
                        <button onClick={() => setQty(i.id, 1)} className="relative h-9 rounded-lg border border-emerald-600 bg-white px-5 text-sm font-bold text-emerald-700 shadow-sm active:scale-95">ADD</button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <p className="pb-4 text-center text-[11px] text-slate-400">Powered by ChatNexGen</p>
      </main>

      {count > 0 && menu.settings.orderingEnabled && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-3">
          <button onClick={() => setCartOpen(true)} className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between rounded-2xl bg-emerald-600 px-5 text-white shadow-lg active:scale-[0.99]">
            <span className="text-left"><span className="block text-xs text-emerald-100">{count} item{count > 1 ? 's' : ''}</span><span className="block text-base font-bold">{m(totals.total)}</span></span>
            <span className="flex items-center gap-1 text-sm font-semibold">View order <ShoppingBag className="size-4" /></span>
          </button>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40" onClick={() => setCartOpen(false)}>
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-lg font-bold">Your order · {menu.table.name}</p>
              <button onClick={() => setCartOpen(false)} aria-label="Close" className="rounded-full p-1 text-slate-500"><X className="size-5" /></button>
            </div>
            {!lines.length ? (
              <p className="py-8 text-center text-sm text-slate-500">Your cart is empty.</p>
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {lines.map((l) => (
                    <li key={l.item.id} className="py-3">
                      <div className="flex items-center gap-2">
                        <GuestDiet diet={l.item.dietType} />
                        <span className="min-w-0 flex-1 text-sm font-semibold">{l.item.name}</span>
                        <span className="flex h-8 items-center rounded-lg border border-emerald-600 text-emerald-700">
                          <button onClick={() => setQty(l.item.id, l.qty - 1)} className="px-2" aria-label="Less"><Minus className="size-3.5" /></button>
                          <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                          <button onClick={() => setQty(l.item.id, l.qty + 1)} className="px-2" aria-label="More"><Plus className="size-3.5" /></button>
                        </span>
                        <span className="w-20 text-right text-sm tabular-nums">{m(l.item.price * l.qty)}</span>
                      </div>
                      <input value={l.notes} onChange={(e) => setCart((c) => ({ ...c, [l.item.id]: { ...c[l.item.id], notes: e.target.value.slice(0, 300) } }))} placeholder="Add a cooking note (less spicy, no onion…)" className="mt-2 h-9 w-full rounded-lg border border-slate-200 px-3 text-[15px] outline-none focus:border-emerald-500" />
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-2">
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" maxLength={120} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-[15px] outline-none focus:border-emerald-500" />
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={menu.settings.requireCustomerPhone ? 'Mobile number (for WhatsApp updates)' : 'Mobile number, for WhatsApp updates (optional)'} inputMode="tel" maxLength={20} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-[15px] outline-none focus:border-emerald-500" />
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything else for the kitchen?" maxLength={500} rows={2} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[15px] outline-none focus:border-emerald-500" />
                </div>
                <dl className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
                  <div className="flex justify-between"><dt className="text-slate-500">Item total</dt><dd className="tabular-nums">{m(totals.subtotal)}</dd></div>
                  {totals.serviceCharge > 0 && <div className="flex justify-between"><dt className="text-slate-500">Service charge ({menu.settings.serviceChargePercent}%)</dt><dd className="tabular-nums">{m(totals.serviceCharge)}</dd></div>}
                  {totals.taxAmount > 0 && <div className="flex justify-between"><dt className="text-slate-500">Taxes ({menu.settings.taxPercent}%)</dt><dd className="tabular-nums">{m(totals.taxAmount)}</dd></div>}
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold"><dt>To pay</dt><dd className="tabular-nums">{m(totals.total)}</dd></div>
                </dl>
                <button onClick={place} disabled={placing} className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-base font-bold text-white disabled:opacity-60">
                  {placing && <Loader2 className="size-5 animate-spin" />} Place order · {m(totals.total)}
                </button>
                <p className="mt-2 text-center text-[11px] text-slate-400">Pay at the end of your meal. The final bill may include changes made by staff.</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
