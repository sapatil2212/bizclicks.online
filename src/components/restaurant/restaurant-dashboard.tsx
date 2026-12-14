'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BellRing, BookOpenText, CalendarClock, ChefHat, Clock, CreditCard, IndianRupee, LayoutGrid, Megaphone, MessageSquare,
  QrCode, Receipt, RefreshCw, Star, UtensilsCrossed,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { AreaChart, BarList } from '@/components/dashboard/charts';
import { useAuth } from '@/hooks/use-auth';
import { LoadState, OrderStatusBadge, Panel, StatTile, money, since, useRestaurantData, useSettings } from './shared';

interface Overview {
  today: { orders: number; revenue: number; averageOrder: number };
  live: { total: number; placed: number; preparing: number; ready: number; served: number };
  openRequests: number;
  tables: { total: number; occupied: number; available: number; reserved: number; cleaning: number };
  menu: { items: number; available: number };
  feedback: { average: number; count: number };
  unpaid: { orders: number; amount: number };
  reservations: { today: number; pending: number };
  activeOrders: Array<{ id: string; orderNumber: number; tableName: string | null; orderType: string; status: string; total: number; items: number; createdAt: string }>;
}

/** The shared workspace analytics (chats, contacts); read-only here. */
interface Chats {
  series: { days: string[]; inbound: number[]; outbound: number[]; bookings: number[] };
  intents: Array<{ label: string; value: number }>;
  recentConversations: Array<{ id: string; name: string; text: string; at: string | null; unread: number }>;
  kpis: { conversations: { open: number; unread: number } };
}

const QUICK_ACTIONS = [
  { href: '/restaurant/orders', label: 'Live orders', hint: 'Accept and track orders', icon: Receipt },
  { href: '/restaurant/kitchen', label: 'Kitchen display', hint: 'Full-screen tickets for the kitchen', icon: ChefHat },
  { href: '/restaurant/qr-codes', label: 'Print QR codes', hint: 'One per table', icon: QrCode },
  { href: '/restaurant/menu', label: 'Update the menu', hint: 'Prices, photos, sold out', icon: BookOpenText },
  { href: '/campaigns', label: 'Send an offer', hint: "Today's special on WhatsApp", icon: Megaphone },
  { href: '/restaurant/payments', label: 'Collect payments', hint: 'Open bills and UPI', icon: CreditCard },
];

/** Restaurant home: today's sales, live orders, tables, requests and WhatsApp chats. */
export function RestaurantDashboard() {
  const { profile } = useAuth();
  const currency = useSettings()?.currency ?? 'INR';
  const { data, error, loading, reload } = useRestaurantData<Overview>('/overview', { kinds: ['order', 'request', 'table', 'payment', 'feedback', 'menu'], pollMs: 60_000 });
  const [chats, setChats] = useState<Chats | null>(null);

  useEffect(() => {
    fetch('/api/analytics/overview?days=7', { cache: 'no-store' })
      .then((r) => r.json())
      .then((b) => { if (b?.success) setChats(b.data); })
      .catch(() => {});
  }, []);

  const firstName = (profile?.full_name ?? '').split(' ')[0];
  const m = (n: number) => money(n, currency);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{firstName ? `Welcome back, ${firstName}` : 'Overview'}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            <UtensilsCrossed className="size-3.5 shrink-0" /> {profile?.business_name ? `${profile.business_name} · ` : ''}Today at a glance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={reload} className="gap-1.5"><RefreshCw className="size-3.5" /> Refresh</Button>
          <Button size="sm" render={<Link href="/restaurant/orders" />} className="gap-1.5"><Receipt className="size-3.5" /> Live orders</Button>
        </div>
      </div>

      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              <StatTile label="Sales today" value={m(data.today.revenue)} sub={`avg ${m(data.today.averageOrder)}`} icon={IndianRupee} tone="good" />
              <StatTile label="Orders today" value={String(data.today.orders)} sub={`${data.live.total} in progress`} icon={Receipt} />
              <StatTile label="New orders" value={String(data.live.placed)} sub="waiting to be accepted" icon={Clock} tone={data.live.placed ? 'warn' : undefined} />
              <StatTile label="Staff requests" value={String(data.openRequests)} sub="open" icon={BellRing} tone={data.openRequests ? 'warn' : undefined} />
              <StatTile label="Tables" value={`${data.tables.occupied}/${data.tables.total}`} sub="occupied" icon={LayoutGrid} />
              <StatTile label="Rating (30d)" value={data.feedback.count ? `${data.feedback.average} ★` : '—'} sub={`${data.feedback.count} reviews`} icon={Star} />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <Panel title="Orders in progress" className="lg:col-span-2" action={<Link href="/restaurant/orders" className="text-xs font-medium text-primary hover:underline">Open board</Link>}>
                {!data.activeOrders.length ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">No orders in progress. Orders placed from table QR codes appear here.</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {data.activeOrders.map((o) => (
                      <li key={o.id}>
                        <Link href="/restaurant/orders" className="flex items-center gap-3 py-2.5 hover:text-primary">
                          <span className="w-12 text-sm font-bold">#{o.orderNumber}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{o.tableName ?? (o.orderType === 'takeaway' ? 'Takeaway' : 'Counter')}</span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" /> {since(o.createdAt)} · {o.items} item(s)</span>
                          </span>
                          <OrderStatusBadge status={o.status} />
                          <span className="w-20 text-right text-sm tabular-nums">{m(o.total)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  {[['New', data.live.placed], ['Kitchen', data.live.preparing], ['Ready', data.live.ready], ['Served', data.live.served]].map(([l, v]) => (
                    <div key={l as string} className="rounded-lg bg-muted/50 py-2"><p className="text-lg font-bold tabular-nums">{v}</p><p className="text-muted-foreground">{l}</p></div>
                  ))}
                </div>
              </Panel>
              <Panel title="Today's floor">
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between"><dt className="text-muted-foreground">Tables available</dt><dd className="font-semibold">{data.tables.available}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Reserved / cleaning</dt><dd className="font-semibold">{data.tables.reserved} / {data.tables.cleaning}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Table reservations today</dt><dd className="font-semibold">{data.reservations.today}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Reservations to confirm</dt><dd className="font-semibold">{data.reservations.pending}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Open bills</dt><dd className="font-semibold">{data.unpaid.orders} · {m(data.unpaid.amount)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Menu items in stock</dt><dd className="font-semibold">{data.menu.available}/{data.menu.items}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" render={<Link href="/restaurant/appointments" />} className="gap-1.5"><CalendarClock className="size-3.5" /> Reservations</Button>
                  <Button size="sm" variant="outline" render={<Link href="/restaurant/tables" />} className="gap-1.5"><LayoutGrid className="size-3.5" /> Tables</Button>
                </div>
              </Panel>
            </div>

            <Panel title="Quick actions">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {QUICK_ACTIONS.map((a) => (
                  <Link key={a.label} href={a.href} className="flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:border-primary/40 hover:bg-primary/5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><a.icon className="size-4" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{a.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{a.hint}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </Panel>
          </>
        )}
      </LoadState>

      {chats && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Panel title="WhatsApp chats & reservations (7 days)" className="lg:col-span-2">
            <AreaChart
              labels={chats.series.days}
              series={[
                { name: 'Messages in', values: chats.series.inbound, color: '#3b82f6' },
                { name: 'Messages out', values: chats.series.outbound, color: '#10b981' },
                { name: 'Reservations', values: chats.series.bookings, color: '#f59e0b' },
              ]}
            />
          </Panel>
          <Panel title="Latest conversations" action={<Link href="/inbox" className="text-xs font-medium text-primary hover:underline">Inbox</Link>}>
            <ul className="divide-y divide-border/60">
              {chats.recentConversations.map((c) => (
                <li key={c.id}>
                  <Link href="/inbox" className="flex items-center gap-3 py-2 hover:text-primary">
                    <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{c.text || '—'}</span>
                    </span>
                    {c.unread > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">{c.unread}</span>}
                  </Link>
                </li>
              ))}
              {!chats.recentConversations.length && <li className="py-6 text-center text-xs text-muted-foreground">No conversations yet.</li>}
            </ul>
            {chats.intents.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold">What guests ask the AI</p>
                <BarList items={chats.intents.slice(0, 4)} />
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
