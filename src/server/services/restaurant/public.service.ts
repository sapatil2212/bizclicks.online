/**
 * Restaurant module: the guest's side, reached by scanning a table QR code.
 *
 *   /dine/[tableToken]          menu, cart, place order, call staff
 *   /dine/order/[trackingToken] order status, pay, feedback
 *
 * No session exists here, so every query uses systemDb with the tenantId
 * resolved from the unguessable table or tracking token. A token only
 * works while its tenant is a restaurant account.
 */

import { z } from 'zod';

import { getBusinessSegment } from '@/lib/business/terminology';
import { ACTIVE_ORDER_STATUSES, REQUEST_TYPES, RESTAURANT_SEGMENT } from '@/lib/restaurant/constants';
import { upiPayLink } from '@/lib/restaurant/pricing';
import { ConflictError, NotFoundError, systemDb, ValidationError } from '../../kernel';
import { emitRestaurant, loadSettings, num, restaurantIdentity } from './common';
import { notifyStaffRequest } from './notify.service';
import { placeOrder, placeOrderSchema, toOrderDto, type PlaceOrderBody } from './order.service';

export const tokenParams = z.object({ token: z.string().min(10).max(40).regex(/^[A-Za-z0-9_-]+$/) });
export { placeOrderSchema };

export const guestRequestSchema = z.object({
  type: z.enum(REQUEST_TYPES),
  note: z.string().trim().max(300).nullish().transform((v) => v || null),
  trackingToken: z.string().max(40).nullish(),
});

export const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  foodRating: z.coerce.number().int().min(1).max(5).nullish().transform((v) => v ?? null),
  serviceRating: z.coerce.number().int().min(1).max(5).nullish().transform((v) => v ?? null),
  comment: z.string().trim().max(1000).nullish().transform((v) => v || null),
});

async function isRestaurantTenant(tenantId: string): Promise<boolean> {
  const tenant = await systemDb.tenant.findUnique({ where: { id: tenantId }, select: { ownerUserId: true, isActive: true } });
  if (!tenant?.isActive) return false;
  const profile = await systemDb.profile.findUnique({ where: { userId: tenant.ownerUserId }, select: { businessType: true } });
  return getBusinessSegment(profile?.businessType) === RESTAURANT_SEGMENT;
}

async function tableByToken(token: string) {
  const table = await systemDb.restaurantTable.findUnique({ where: { qrToken: token } });
  if (!table || !table.isActive || !(await isRestaurantTenant(table.tenantId))) throw new NotFoundError('Table', { details: { hint: 'This QR code is no longer active. Please ask the staff.' } });
  return table;
}

async function orderByToken(token: string) {
  const order = await systemDb.restaurantOrder.findUnique({ where: { trackingToken: token }, include: { items: { orderBy: { createdAt: 'asc' } }, payments: { orderBy: { createdAt: 'asc' } } } });
  if (!order || !(await isRestaurantTenant(order.tenantId))) throw new NotFoundError('Order');
  return order;
}

function guestSettings(s: Awaited<ReturnType<typeof loadSettings>>) {
  return {
    currency: s.currency,
    taxPercent: s.taxPercent,
    serviceChargePercent: s.serviceChargePercent,
    orderingEnabled: s.orderingEnabled,
    requireCustomerPhone: s.requireCustomerPhone,
    paymentMethods: s.paymentMethods,
    upiEnabled: Boolean(s.upiId) && s.paymentMethods.includes('upi'),
    feedbackEnabled: s.feedbackEnabled,
    welcomeMessage: s.welcomeMessage,
  };
}

export async function tableMenu(token: string) {
  const table = await tableByToken(token);
  const [settings, identity, categories, items] = await Promise.all([
    loadSettings(table.tenantId),
    restaurantIdentity(table.tenantId),
    systemDb.restaurantMenuCategory.findMany({ where: { tenantId: table.tenantId, isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    systemDb.restaurantMenuItem.findMany({ where: { tenantId: table.tenantId }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
  ]);
  const activeCategoryIds = new Set(categories.map((c) => c.id));
  return {
    restaurant: { name: identity.name, whatsappNumber: identity.whatsappNumber },
    table: { name: table.name, area: table.area },
    settings: guestSettings(settings),
    categories: categories.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    // Items in a hidden category stay hidden; uncategorised items show under "More".
    items: items
      .filter((i) => !i.categoryId || activeCategoryIds.has(i.categoryId))
      .map((i) => ({ id: i.id, categoryId: i.categoryId, name: i.name, description: i.description, price: num(i.price), imageUrl: i.imageUrl, dietType: i.dietType, isAvailable: i.isAvailable, isFeatured: i.isFeatured, prepMinutes: i.prepMinutes })),
  };
}

export async function placeTableOrder(token: string, body: PlaceOrderBody, origin: string) {
  const table = await tableByToken(token);
  const order = await placeOrder({ tenantId: table.tenantId, source: 'qr', orderType: 'dine_in', table: { id: table.id, name: table.name }, body, origin });
  return { trackingToken: order.trackingToken, orderNumber: order.orderNumber };
}

export async function guestRequest(token: string, body: z.infer<typeof guestRequestSchema>) {
  const table = await tableByToken(token);
  // One open request of a kind per table: repeated taps don't pile up.
  const recent = await systemDb.restaurantStaffRequest.findFirst({ where: { tenantId: table.tenantId, tableId: table.id, type: body.type, status: { in: ['open', 'acknowledged'] } }, select: { id: true } });
  if (recent) return { id: recent.id, duplicate: true };
  const order = body.trackingToken ? await systemDb.restaurantOrder.findUnique({ where: { trackingToken: body.trackingToken }, select: { id: true, tenantId: true } }) : null;
  const r = await systemDb.restaurantStaffRequest.create({
    data: { tenantId: table.tenantId, tableId: table.id, tableName: table.name, orderId: order?.tenantId === table.tenantId ? order.id : null, type: body.type, note: body.note },
  });
  emitRestaurant(table.tenantId, 'request', { id: r.id, event: 'created' });
  void notifyStaffRequest(table.tenantId, { tableName: table.name, type: body.type, note: body.note });
  return { id: r.id, duplicate: false };
}

export async function trackOrder(token: string) {
  const row = await orderByToken(token);
  const [settings, identity, feedback, table] = await Promise.all([
    loadSettings(row.tenantId),
    restaurantIdentity(row.tenantId),
    systemDb.restaurantFeedback.findUnique({ where: { orderId: row.id }, select: { rating: true } }),
    row.tableId ? systemDb.restaurantTable.findUnique({ where: { id: row.tableId }, select: { qrToken: true, isActive: true } }) : null,
  ]);
  const o = toOrderDto(row);
  const upi = settings.upiId && settings.paymentMethods.includes('upi') && o.balance > 0 && o.status !== 'cancelled'
    ? upiPayLink({ upiId: settings.upiId, payeeName: settings.upiPayeeName || identity.name, amount: o.balance, note: `Order ${o.orderNumber}` })
    : null;
  return {
    restaurant: { name: identity.name, whatsappNumber: identity.whatsappNumber, googleReviewUrl: settings.googleReviewUrl },
    currency: settings.currency,
    feedbackEnabled: settings.feedbackEnabled,
    feedbackGiven: Boolean(feedback),
    tableToken: table?.isActive ? table.qrToken : null,
    upiLink: upi,
    order: {
      orderNumber: o.orderNumber,
      tableName: o.tableName,
      status: o.status,
      paymentStatus: o.paymentStatus,
      subtotal: o.subtotal,
      taxAmount: o.taxAmount,
      serviceCharge: o.serviceCharge,
      discount: o.discount,
      total: o.total,
      amountPaid: o.amountPaid,
      balance: o.balance,
      customerName: o.customerName,
      notes: o.notes,
      cancelReason: o.cancelReason,
      createdAt: o.createdAt,
      acceptedAt: o.acceptedAt,
      readyAt: o.readyAt,
      servedAt: o.servedAt,
      completedAt: o.completedAt,
      cancelledAt: o.cancelledAt,
      items: o.items.map((i) => ({ name: i.name, dietType: i.dietType, unitPrice: i.unitPrice, quantity: i.quantity, lineTotal: i.lineTotal, notes: i.notes })),
      active: (ACTIVE_ORDER_STATUSES as readonly string[]).includes(o.status),
    },
  };
}

export async function submitFeedback(token: string, body: z.infer<typeof feedbackSchema>) {
  const order = await orderByToken(token);
  const settings = await loadSettings(order.tenantId);
  if (!settings.feedbackEnabled) throw new ValidationError('Feedback is not open for this restaurant.');
  if (order.status === 'cancelled') throw new ValidationError('This order was cancelled.');
  if (await systemDb.restaurantFeedback.findUnique({ where: { orderId: order.id }, select: { id: true } })) throw new ConflictError('Thanks, we already have your feedback for this order.');
  await systemDb.restaurantFeedback.create({
    data: { tenantId: order.tenantId, orderId: order.id, tableName: order.tableName, rating: body.rating, foodRating: body.foodRating, serviceRating: body.serviceRating, comment: body.comment, customerName: order.customerName, customerPhone: order.customerPhone },
  });
  emitRestaurant(order.tenantId, 'feedback', { orderId: order.id });
  return { ok: true, googleReviewUrl: body.rating >= 4 ? settings.googleReviewUrl : null };
}
