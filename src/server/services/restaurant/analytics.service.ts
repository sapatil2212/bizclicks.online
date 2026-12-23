/**
 * Restaurant module: the restaurant dashboard home and Sales & Analytics.
 * Days and hours are bucketed in the app's time zone (APP_TIMEZONE).
 */

import { z } from 'zod';

import { ACTIVE_ORDER_STATUSES } from '@/lib/restaurant/constants';
import { type TenantDb } from '../../kernel';
import { num } from './common';

/** Timezone used for bucketing restaurant daily totals and hourly heatmaps. */
const RESTAURANT_TIME_ZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

const DAY = 86_400_000;
const round2 = (n: number) => Math.round(n * 100) / 100;

function parts(d: Date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: RESTAURANT_TIME_ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  ) as Record<string, string>;
}
const dayKey = (d: Date) => {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}`;
};
const hourOf = (d: Date) => Number(parts(d).hour) % 24;

/** UTC offset of the app time zone at an instant, in ms. */
function tzOffsetMs(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: RESTAURANT_TIME_ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  ) as Record<string, string>;
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second)) - Math.floor(d.getTime() / 1000) * 1000;
}

/** Start of the local day `daysAgo` days back, as an instant. */
export function localDayStart(daysAgo: number): Date {
  const now = new Date();
  const key = dayKey(new Date(now.getTime() - daysAgo * DAY));
  return new Date(new Date(`${key}T00:00:00Z`).getTime() - tzOffsetMs(now));
}

export const analyticsSchema = z.object({ days: z.coerce.number().int().refine((n) => [1, 7, 30, 90].includes(n)).default(30) });

export async function salesAnalytics(db: TenantDb, q: z.infer<typeof analyticsSchema>) {
  const since = localDayStart(q.days - 1);
  const prevSince = new Date(since.getTime() - q.days * DAY);
  const [orders, prev, payments] = await Promise.all([
    db.restaurantOrder.findMany({
      where: { createdAt: { gte: since } },
      select: { id: true, createdAt: true, status: true, total: true, tableName: true, orderType: true, source: true, items: { select: { name: true, quantity: true, lineTotal: true } } },
      take: 20_000,
    }),
    db.restaurantOrder.aggregate({ where: { createdAt: { gte: prevSince, lt: since }, status: { not: 'cancelled' } }, _sum: { total: true }, _count: { _all: true } }),
    db.restaurantPayment.findMany({ where: { createdAt: { gte: since }, status: 'completed' }, select: { amount: true, method: true } }),
  ]);
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const revenue = round2(valid.reduce((s, o) => s + num(o.total), 0));
  const prevRevenue = num(prev._sum.total);
  const trend = (cur: number, before: number) => (before ? Math.round(((cur - before) / before) * 100) : cur ? 100 : 0);

  const days = Array.from({ length: q.days }, (_, i) => dayKey(new Date(since.getTime() + i * DAY + DAY / 2)));
  const idx = new Map(days.map((d, i) => [d, i]));
  const revenueSeries = days.map(() => 0);
  const orderSeries = days.map(() => 0);
  const hours = Array.from({ length: 24 }, () => 0);
  const items = new Map<string, { qty: number; revenue: number }>();
  const tables = new Map<string, number>();
  for (const o of valid) {
    const i = idx.get(dayKey(o.createdAt));
    if (i !== undefined) {
      revenueSeries[i] = round2(revenueSeries[i] + num(o.total));
      orderSeries[i] += 1;
    }
    hours[hourOf(o.createdAt)] += 1;
    for (const it of o.items) {
      const cur = items.get(it.name) ?? { qty: 0, revenue: 0 };
      items.set(it.name, { qty: cur.qty + it.quantity, revenue: round2(cur.revenue + num(it.lineTotal)) });
    }
    const t = o.tableName || (o.orderType === 'takeaway' ? 'Takeaway' : 'Counter');
    tables.set(t, round2((tables.get(t) ?? 0) + num(o.total)));
  }
  const methods = new Map<string, number>();
  for (const p of payments) methods.set(p.method, round2((methods.get(p.method) ?? 0) + num(p.amount)));
  const top = [...items.entries()].map(([name, v]) => ({ name, ...v }));

  return {
    range: q.days,
    kpis: {
      revenue,
      revenueTrend: trend(revenue, prevRevenue),
      orders: valid.length,
      ordersTrend: trend(valid.length, prev._count._all),
      averageOrder: valid.length ? round2(revenue / valid.length) : 0,
      itemsSold: valid.reduce((s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0), 0),
      cancelled: orders.length - valid.length,
      cancelRate: orders.length ? Math.round(((orders.length - valid.length) / orders.length) * 1000) / 10 : 0,
      collected: round2(payments.reduce((s, p) => s + num(p.amount), 0)),
    },
    series: { days, revenue: revenueSeries, orders: orderSeries },
    byHour: hours.map((value, h) => ({ label: `${((h + 11) % 12) + 1}${h < 12 ? 'am' : 'pm'}`, value })),
    topItemsByQty: [...top].sort((a, b) => b.qty - a.qty).slice(0, 10),
    topItemsByRevenue: [...top].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    byTable: [...tables.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 10),
    byMethod: [...methods.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
    bySource: [
      { label: 'Table QR', value: valid.filter((o) => o.source === 'qr').length },
      { label: 'Staff', value: valid.filter((o) => o.source === 'staff').length },
    ],
  };
}

/** Restaurant dashboard home: today at a glance. */
export async function restaurantOverview(db: TenantDb) {
  const todayStart = localDayStart(0);
  const todayDate = new Date(`${dayKey(new Date())}T00:00:00Z`); // @db.Date columns
  const monthStart = new Date(Date.now() - 30 * DAY);
  const business = await db.businessProfile.findFirst({ select: { id: true } });
  const [today, active, openRequests, tables, menuItems, availableItems, feedback, unpaid, reservationsToday, reservationsPending] = await Promise.all([
    db.restaurantOrder.findMany({ where: { createdAt: { gte: todayStart } }, select: { status: true, total: true } }),
    db.restaurantOrder.findMany({
      where: { status: { in: [...ACTIVE_ORDER_STATUSES] } },
      orderBy: { createdAt: 'asc' },
      take: 50,
      select: { id: true, orderNumber: true, tableName: true, orderType: true, status: true, total: true, createdAt: true, _count: { select: { items: true } } },
    }),
    db.restaurantStaffRequest.count({ where: { status: { in: ['open', 'acknowledged'] } } }),
    db.restaurantTable.groupBy({ by: ['status'], where: { isActive: true }, _count: { _all: true } }),
    db.restaurantMenuItem.count(),
    db.restaurantMenuItem.count({ where: { isAvailable: true } }),
    db.restaurantFeedback.aggregate({ where: { createdAt: { gte: monthStart } }, _avg: { rating: true }, _count: { _all: true } }),
    db.restaurantOrder.aggregate({ where: { status: { not: 'cancelled' }, paymentStatus: { in: ['unpaid', 'partial'] } }, _sum: { total: true, amountPaid: true }, _count: { _all: true } }),
    business ? db.businessEnquiry.count({ where: { businessId: business.id, status: { in: ['pending', 'confirmed'] }, preferredDate: todayDate } }) : 0,
    business ? db.businessEnquiry.count({ where: { businessId: business.id, status: 'pending', preferredDate: { gte: todayDate } } }) : 0,
  ]);
  const validToday = today.filter((o) => o.status !== 'cancelled');
  const tableCount = (s: string) => tables.find((t) => t.status === s)?._count._all ?? 0;
  const statusCount = (s: string) => active.filter((o) => o.status === s).length;
  return {
    today: {
      orders: validToday.length,
      revenue: round2(validToday.reduce((s, o) => s + num(o.total), 0)),
      averageOrder: validToday.length ? round2(validToday.reduce((s, o) => s + num(o.total), 0) / validToday.length) : 0,
    },
    live: { total: active.length, placed: statusCount('placed'), preparing: statusCount('accepted') + statusCount('preparing'), ready: statusCount('ready'), served: statusCount('served') },
    openRequests,
    tables: { total: tables.reduce((s, t) => s + t._count._all, 0), occupied: tableCount('occupied'), available: tableCount('available'), reserved: tableCount('reserved'), cleaning: tableCount('cleaning') },
    menu: { items: menuItems, available: availableItems },
    feedback: { average: feedback._avg.rating ? Math.round(feedback._avg.rating * 10) / 10 : 0, count: feedback._count._all },
    unpaid: { orders: unpaid._count._all, amount: round2(num(unpaid._sum.total) - num(unpaid._sum.amountPaid)) },
    reservations: { today: reservationsToday, pending: reservationsPending },
    activeOrders: active.slice(0, 8).map((o) => ({ id: o.id, orderNumber: o.orderNumber, tableName: o.tableName, orderType: o.orderType, status: o.status, total: num(o.total), items: o._count.items, createdAt: o.createdAt })),
  };
}
