/**
 * Restaurant module: orders and payments.
 *
 * `placeOrder` serves both the guest's table page (source "qr") and staff
 * taking an order on the dashboard (source "staff"). It runs on systemDb
 * inside a transaction with an explicit tenantId: guests have no session,
 * and the per-tenant order number needs a read-then-insert in one unit.
 */

import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { ACTIVE_ORDER_STATUSES, canMoveOrder, ORDER_STATUSES, PAYMENT_METHODS, type OrderStatus } from '@/lib/restaurant/constants';
import { computeTotals, lineTotal, paymentStatusFor } from '@/lib/restaurant/pricing';
import { ConflictError, NotFoundError, systemDb, ValidationError, type TenantDb } from '../../kernel';
import { localDayStart } from './analytics.service';
import { emitRestaurant, loadSettings, newPublicToken, normalizePhone, num } from './common';
import { notifyGuest, notifyStaffNewOrder, type NotifyOrder } from './notify.service';

export const orderLineSchema = z.object({
  menuItemId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(50),
  notes: z.string().trim().max(300).nullish().transform((v) => v || null),
});

export const placeOrderSchema = z.object({
  items: z.array(orderLineSchema).min(1, 'Add at least one item').max(60),
  customerName: z.string().trim().max(120).nullish().transform((v) => v || null),
  customerPhone: z.string().trim().max(20).nullish().transform((v) => v || null),
  notes: z.string().trim().max(500).nullish().transform((v) => v || null),
});
export type PlaceOrderBody = z.infer<typeof placeOrderSchema>;

export const staffOrderSchema = placeOrderSchema.extend({
  tableId: z.string().uuid().nullish().transform((v) => v ?? null),
  orderType: z.enum(['dine_in', 'takeaway']).default('dine_in'),
  discount: z.coerce.number().min(0).max(9_999_999).default(0),
});
export type StaffOrderBody = z.infer<typeof staffOrderSchema>;

export const orderListSchema = z.object({
  scope: z.enum(['active', 'today', 'all']).default('active'),
  status: z.enum(ORDER_STATUSES).optional(),
  search: z.string().trim().max(80).optional(),
  days: z.coerce.number().int().min(1).max(365).default(30),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  cancelReason: z.string().trim().max(300).nullish().transform((v) => v || null),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().positive().max(9_999_999),
  method: z.enum(PAYMENT_METHODS),
  reference: z.string().trim().max(120).nullish().transform((v) => v || null),
  notes: z.string().trim().max(300).nullish().transform((v) => v || null),
});

export const discountSchema = z.object({ discount: z.coerce.number().min(0).max(9_999_999) });

const orderInclude = {
  items: { orderBy: { createdAt: 'asc' } },
  payments: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.RestaurantOrderInclude;
type OrderRow = Prisma.RestaurantOrderGetPayload<{ include: typeof orderInclude }>;

export function toOrderDto(o: OrderRow) {
  const total = num(o.total);
  const paid = num(o.amountPaid);
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    tableId: o.tableId,
    tableName: o.tableName,
    source: o.source,
    orderType: o.orderType,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    status: o.status,
    paymentStatus: o.paymentStatus,
    subtotal: num(o.subtotal),
    taxAmount: num(o.taxAmount),
    serviceCharge: num(o.serviceCharge),
    discount: num(o.discount),
    total,
    amountPaid: paid,
    balance: Math.max(0, Math.round((total - paid) * 100) / 100),
    notes: o.notes,
    cancelReason: o.cancelReason,
    trackingToken: o.trackingToken,
    createdAt: o.createdAt,
    acceptedAt: o.acceptedAt,
    readyAt: o.readyAt,
    servedAt: o.servedAt,
    completedAt: o.completedAt,
    cancelledAt: o.cancelledAt,
    items: o.items.map((i) => ({ id: i.id, menuItemId: i.menuItemId, name: i.name, dietType: i.dietType, unitPrice: num(i.unitPrice), quantity: i.quantity, lineTotal: num(i.lineTotal), notes: i.notes })),
    payments: o.payments.map((p) => ({ id: p.id, amount: num(p.amount), method: p.method, reference: p.reference, status: p.status, notes: p.notes, createdAt: p.createdAt })),
  };
}
export type OrderDto = ReturnType<typeof toOrderDto>;

export function toNotifyOrder(o: OrderDto & { contactId?: string | null }): NotifyOrder {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    tableName: o.tableName,
    orderType: o.orderType,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    contactId: o.contactId ?? null,
    total: o.total,
    trackingToken: o.trackingToken,
    cancelReason: o.cancelReason,
    items: o.items.map((i) => ({ name: i.name, quantity: i.quantity })),
  };
}

/** Links the guest to the CRM contact for their number (creates one if new). */
async function upsertGuestContact(tenantId: string, phone: string, name: string | null): Promise<string | null> {
  const tenant = await systemDb.tenant.findUnique({ where: { id: tenantId }, select: { ownerUserId: true } });
  if (!tenant) return null;
  const existing = await systemDb.contact.findFirst({ where: { tenantId, phone }, select: { id: true, name: true } });
  if (existing) {
    if (!existing.name && name) await systemDb.contact.update({ where: { id: existing.id }, data: { name } });
    return existing.id;
  }
  const created = await systemDb.contact.create({ data: { tenantId, userId: tenant.ownerUserId, phone, name }, select: { id: true } });
  return created.id;
}

export interface PlaceOrderInput {
  tenantId: string;
  source: 'qr' | 'staff';
  orderType: 'dine_in' | 'takeaway';
  table: { id: string; name: string } | null;
  body: PlaceOrderBody;
  discount?: number;
  origin: string | null;
}

export async function placeOrder(input: PlaceOrderInput): Promise<OrderDto> {
  const { tenantId, body } = input;
  const settings = await loadSettings(tenantId);
  if (input.source === 'qr' && !settings.orderingEnabled) throw new ValidationError('Ordering from the table is turned off right now. Please ask the staff.');

  const phone = body.customerPhone ? normalizePhone(body.customerPhone) : null;
  if (body.customerPhone && !phone) throw new ValidationError('Enter a valid mobile number.');
  if (input.source === 'qr' && settings.requireCustomerPhone && !phone) throw new ValidationError('Please enter your mobile number to place the order.');

  const ids = [...new Set(body.items.map((l) => l.menuItemId))];
  const menu = await systemDb.restaurantMenuItem.findMany({ where: { tenantId, id: { in: ids } } });
  const byId = new Map(menu.map((m) => [m.id, m]));
  const unavailable = body.items.filter((l) => !byId.get(l.menuItemId)?.isAvailable);
  if (unavailable.length) {
    const names = unavailable.map((l) => byId.get(l.menuItemId)?.name).filter(Boolean);
    throw new ValidationError(names.length ? `Not available right now: ${names.join(', ')}. Please remove it and try again.` : 'Some items are no longer on the menu. Please refresh the menu.');
  }

  const lines = body.items.map((l) => {
    const m = byId.get(l.menuItemId)!;
    const unitPrice = num(m.price);
    return { menuItemId: m.id, name: m.name, dietType: m.dietType, unitPrice, quantity: l.quantity, lineTotal: lineTotal({ unitPrice, quantity: l.quantity }), notes: l.notes };
  });
  const totals = computeTotals(lines, { taxPercent: settings.taxPercent, serviceChargePercent: settings.serviceChargePercent, discount: input.discount ?? 0 });
  const contactId = phone ? await upsertGuestContact(tenantId, phone, body.customerName).catch(() => null) : null;
  const autoAccept = input.source === 'staff' || settings.autoAcceptOrders;

  // Order numbers count up per restaurant; retry if two orders race for the same number.
  let row: OrderRow | null = null;
  for (let attempt = 0; attempt < 4 && !row; attempt += 1) {
    try {
      row = await systemDb.$transaction(async (tx) => {
        const last = await tx.restaurantOrder.findFirst({ where: { tenantId }, orderBy: { orderNumber: 'desc' }, select: { orderNumber: true } });
        const created = await tx.restaurantOrder.create({
          data: {
            tenantId,
            orderNumber: (last?.orderNumber ?? 0) + 1,
            tableId: input.table?.id ?? null,
            tableName: input.table?.name ?? null,
            source: input.source,
            orderType: input.orderType,
            customerName: body.customerName,
            customerPhone: phone,
            contactId,
            status: autoAccept ? 'accepted' : 'placed',
            acceptedAt: autoAccept ? new Date() : null,
            paymentStatus: paymentStatusFor(totals.total, 0),
            ...totals,
            notes: body.notes,
            trackingToken: newPublicToken(),
            items: { create: lines.map((l) => ({ ...l, tenantId })) },
          },
          include: orderInclude,
        });
        if (input.table) await tx.restaurantTable.update({ where: { id: input.table.id }, data: { status: 'occupied' } });
        return created;
      });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e;
    }
  }
  if (!row) throw new ConflictError('The restaurant is busy, please try again.');

  const dto = toOrderDto(row);
  emitRestaurant(tenantId, 'order', { id: dto.id, event: 'created' });
  const notify = { ...toNotifyOrder(dto), contactId };
  void notifyStaffNewOrder(tenantId, notify, input.origin);
  void notifyGuest(tenantId, autoAccept ? 'order_accepted' : 'order_placed', notify, input.origin);
  return dto;
}

// ── dashboard ──────────────────────────────────────────────────────

export async function listOrders(db: TenantDb, q: z.infer<typeof orderListSchema>) {
  const where: Prisma.RestaurantOrderWhereInput = {};
  if (q.scope === 'active') where.status = { in: [...ACTIVE_ORDER_STATUSES] };
  else if (q.scope === 'today') where.createdAt = { gte: localDayStart(0) };
  else where.createdAt = { gte: new Date(Date.now() - q.days * 86_400_000) };
  if (q.status) where.status = q.status;
  if (q.search) {
    const n = Number(q.search.replace(/^#/, ''));
    where.OR = [
      ...(Number.isInteger(n) && n > 0 ? [{ orderNumber: n }] : []),
      { customerName: { contains: q.search } },
      { customerPhone: { contains: q.search.replace(/\D/g, '') || q.search } },
      { tableName: { contains: q.search } },
    ];
  }
  const rows = await db.restaurantOrder.findMany({ where, include: orderInclude, orderBy: { createdAt: q.scope === 'active' ? 'asc' : 'desc' }, take: q.limit });
  return rows.map(toOrderDto);
}

async function findOrder(db: TenantDb, id: string): Promise<OrderRow> {
  const o = await db.restaurantOrder.findFirst({ where: { id }, include: orderInclude });
  if (!o) throw new NotFoundError('Order');
  return o;
}

export async function getOrder(db: TenantDb, id: string) {
  return toOrderDto(await findOrder(db, id));
}

const STAMP: Partial<Record<OrderStatus, 'acceptedAt' | 'readyAt' | 'servedAt' | 'completedAt' | 'cancelledAt'>> = {
  accepted: 'acceptedAt',
  ready: 'readyAt',
  served: 'servedAt',
  completed: 'completedAt',
  cancelled: 'cancelledAt',
};

/** Frees the table once it has no active orders left. */
async function releaseTableIfIdle(db: TenantDb, tableId: string | null) {
  if (!tableId) return;
  const open = await db.restaurantOrder.count({ where: { tableId, status: { in: [...ACTIVE_ORDER_STATUSES] } } });
  if (!open) await db.restaurantTable.updateMany({ where: { id: tableId, status: 'occupied' }, data: { status: 'available' } });
}

export async function updateOrderStatus(db: TenantDb, id: string, body: z.infer<typeof statusSchema>, origin: string | null) {
  const o = await findOrder(db, id);
  if (o.status === body.status) return toOrderDto(o);
  if (!canMoveOrder(o.status, body.status)) throw new ValidationError(`An order that is ${o.status} cannot be marked ${body.status}.`);
  const stamp = STAMP[body.status];
  const data: Prisma.RestaurantOrderUpdateInput = { status: body.status, ...(stamp ? { [stamp]: new Date() } : {}) };
  if (body.status === 'accepted' || body.status === 'preparing') data.acceptedAt = o.acceptedAt ?? new Date();
  if (body.status === 'cancelled') data.cancelReason = body.cancelReason;
  const updated = await db.restaurantOrder.update({ where: { id }, data, include: orderInclude });
  if (body.status === 'completed' || body.status === 'cancelled') await releaseTableIfIdle(db, o.tableId);

  const dto = toOrderDto(updated);
  emitRestaurant(o.tenantId, 'order', { id, event: 'status', status: body.status });
  const event = ({ accepted: 'order_accepted', ready: 'order_ready', completed: 'order_completed', cancelled: 'order_cancelled' } as const)[body.status as 'accepted' | 'ready' | 'completed' | 'cancelled'];
  // "Preparing" straight from "placed" also tells the guest it was accepted.
  const guestEvent = event ?? (body.status === 'preparing' && o.status === 'placed' ? 'order_accepted' : null);
  if (guestEvent) void notifyGuest(o.tenantId, guestEvent, { ...toNotifyOrder(dto), contactId: o.contactId }, origin);
  return dto;
}

/** Discount comes off the bill as placed (subtotal + service charge + tax). */
export async function setOrderDiscount(db: TenantDb, id: string, discount: number) {
  const o = await findOrder(db, id);
  if (o.status === 'cancelled') throw new ValidationError('This order is cancelled.');
  const gross = Math.round((num(o.subtotal) + num(o.serviceCharge) + num(o.taxAmount)) * 100);
  const off = Math.min(Math.round(discount * 100), gross);
  const total = (gross - off) / 100;
  const updated = await db.restaurantOrder.update({
    where: { id },
    data: { discount: off / 100, total, paymentStatus: paymentStatusFor(total, num(o.amountPaid)) },
    include: orderInclude,
  });
  emitRestaurant(o.tenantId, 'order', { id, event: 'updated' });
  return toOrderDto(updated);
}

export async function recordPayment(db: TenantDb, id: string, body: z.infer<typeof paymentSchema>, userId: string) {
  const o = await findOrder(db, id);
  if (o.status === 'cancelled') throw new ValidationError('This order is cancelled.');
  const balance = Math.round((num(o.total) - num(o.amountPaid)) * 100) / 100;
  if (balance <= 0) throw new ValidationError('This order is already fully paid.');
  if (body.amount - balance > 0.009) throw new ValidationError(`The balance is only ${balance.toFixed(2)}.`);
  const paid = Math.round((num(o.amountPaid) + body.amount) * 100) / 100;
  await db.restaurantPayment.create({ data: { tenantId: o.tenantId, orderId: id, amount: body.amount, method: body.method, reference: body.reference, notes: body.notes, receivedBy: userId } });
  const updated = await db.restaurantOrder.update({ where: { id }, data: { amountPaid: paid, paymentStatus: paymentStatusFor(num(o.total), paid) }, include: orderInclude });
  emitRestaurant(o.tenantId, 'payment', { id });
  return toOrderDto(updated);
}

/** Marks a payment refunded and takes it off the order's paid amount. */
export async function refundPayment(db: TenantDb, orderId: string, paymentId: string) {
  const o = await findOrder(db, orderId);
  const p = o.payments.find((x) => x.id === paymentId);
  if (!p) throw new NotFoundError('Payment');
  if (p.status === 'refunded') return toOrderDto(o);
  const paid = Math.max(0, Math.round((num(o.amountPaid) - num(p.amount)) * 100) / 100);
  await db.restaurantPayment.update({ where: { id: paymentId }, data: { status: 'refunded' } });
  const status = paid <= 0 ? 'refunded' : paymentStatusFor(num(o.total), paid);
  const updated = await db.restaurantOrder.update({ where: { id: orderId }, data: { amountPaid: paid, paymentStatus: status }, include: orderInclude });
  emitRestaurant(o.tenantId, 'payment', { id: orderId });
  return toOrderDto(updated);
}

export const paymentListSchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

/** Payments page: recent payments, method split, and orders still owing. */
export async function listPayments(db: TenantDb, q: z.infer<typeof paymentListSchema>) {
  // "Today" is the restaurant's calendar day, as on the Overview and Sales pages.
  const since = q.days === 1 ? localDayStart(0) : new Date(Date.now() - q.days * 86_400_000);
  const [payments, unpaid] = await Promise.all([
    db.restaurantPayment.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 500, include: { order: { select: { orderNumber: true, tableName: true, customerName: true } } } }),
    db.restaurantOrder.findMany({ where: { status: { not: 'cancelled' }, paymentStatus: { in: ['unpaid', 'partial'] } }, include: orderInclude, orderBy: { createdAt: 'desc' }, take: 200 }),
  ]);
  const completed = payments.filter((p) => p.status === 'completed');
  const byMethod = new Map<string, number>();
  for (const p of completed) byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + num(p.amount));
  return {
    totals: {
      collected: Math.round(completed.reduce((s, p) => s + num(p.amount), 0) * 100) / 100,
      refunded: Math.round(payments.filter((p) => p.status === 'refunded').reduce((s, p) => s + num(p.amount), 0) * 100) / 100,
      outstanding: Math.round(unpaid.reduce((s, o) => s + num(o.total) - num(o.amountPaid), 0) * 100) / 100,
      count: completed.length,
    },
    byMethod: [...byMethod.entries()].map(([label, value]) => ({ label, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value),
    payments: payments.map((p) => ({ id: p.id, orderId: p.orderId, orderNumber: p.order.orderNumber, tableName: p.order.tableName, customerName: p.order.customerName, amount: num(p.amount), method: p.method, reference: p.reference, status: p.status, createdAt: p.createdAt })),
    unpaid: unpaid.map(toOrderDto),
  };
}
