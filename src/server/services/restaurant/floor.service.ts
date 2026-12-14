/**
 * Restaurant module: staff requests from tables, guest feedback, and the
 * WhatsApp notification log. Dashboard-side (tenant-scoped client).
 */

import { z } from 'zod';

import { REQUEST_STATUSES } from '@/lib/restaurant/constants';
import { NotFoundError, type TenantDb } from '../../kernel';
import { emitRestaurant } from './common';

export const requestListSchema = z.object({ scope: z.enum(['open', 'all']).default('open') });
export const requestStatusSchema = z.object({ status: z.enum(REQUEST_STATUSES) });

export async function listRequests(db: TenantDb, q: z.infer<typeof requestListSchema>) {
  const rows = await db.restaurantStaffRequest.findMany({
    where: q.scope === 'open' ? { status: { in: ['open', 'acknowledged'] } } : { createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } },
    orderBy: { createdAt: q.scope === 'open' ? 'asc' : 'desc' },
    take: 300,
  });
  return rows.map((r) => ({ id: r.id, tableId: r.tableId, tableName: r.tableName, orderId: r.orderId, type: r.type, note: r.note, status: r.status, createdAt: r.createdAt, acknowledgedAt: r.acknowledgedAt, resolvedAt: r.resolvedAt }));
}

export async function updateRequestStatus(db: TenantDb, id: string, status: z.infer<typeof requestStatusSchema>['status']) {
  const r = await db.restaurantStaffRequest.findFirst({ where: { id } });
  if (!r) throw new NotFoundError('Request');
  const now = new Date();
  await db.restaurantStaffRequest.update({
    where: { id },
    data: { status, acknowledgedAt: status !== 'open' ? r.acknowledgedAt ?? now : null, resolvedAt: status === 'resolved' ? now : null },
  });
  emitRestaurant(r.tenantId, 'request', { id, status });
  return { id, status };
}

export async function resolveAllRequests(db: TenantDb) {
  const res = await db.restaurantStaffRequest.updateMany({ where: { status: { in: ['open', 'acknowledged'] } }, data: { status: 'resolved', resolvedAt: new Date() } });
  const any = await db.restaurantStaffRequest.findFirst({ select: { tenantId: true } });
  if (any) emitRestaurant(any.tenantId, 'request', { event: 'resolved_all' });
  return { resolved: res.count };
}

export const feedbackListSchema = z.object({ days: z.coerce.number().int().min(1).max(365).default(90) });

export async function listFeedback(db: TenantDb, q: z.infer<typeof feedbackListSchema>) {
  const rows = await db.restaurantFeedback.findMany({ where: { createdAt: { gte: new Date(Date.now() - q.days * 86_400_000) } }, orderBy: { createdAt: 'desc' }, take: 500 });
  const avg = (vals: number[]) => (vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0);
  const dist = [5, 4, 3, 2, 1].map((star) => ({ label: `${star} star`, value: rows.filter((r) => r.rating === star).length }));
  const orderNumbers = new Map(
    (await db.restaurantOrder.findMany({ where: { id: { in: rows.map((r) => r.orderId).filter((x): x is string => Boolean(x)) } }, select: { id: true, orderNumber: true } })).map((o) => [o.id, o.orderNumber]),
  );
  return {
    stats: {
      count: rows.length,
      average: avg(rows.map((r) => r.rating)),
      food: avg(rows.map((r) => r.foodRating).filter((v): v is number => v !== null)),
      service: avg(rows.map((r) => r.serviceRating).filter((v): v is number => v !== null)),
      happy: rows.filter((r) => r.rating >= 4).length,
      unhappy: rows.filter((r) => r.rating <= 2).length,
    },
    distribution: dist,
    items: rows.map((r) => ({ id: r.id, orderNumber: r.orderId ? orderNumbers.get(r.orderId) ?? null : null, tableName: r.tableName, rating: r.rating, foodRating: r.foodRating, serviceRating: r.serviceRating, comment: r.comment, customerName: r.customerName, customerPhone: r.customerPhone, createdAt: r.createdAt })),
  };
}

export async function listNotificationLog(db: TenantDb) {
  const rows = await db.restaurantNotificationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  return rows.map((r) => ({ id: r.id, event: r.event, audience: r.audience, recipient: r.recipient, status: r.status, error: r.error, message: r.message, createdAt: r.createdAt }));
}
