/**
 * Restaurant QR ordering & management (restaurant segment only).
 *
 * Dashboard (session, restaurant accounts only):
 *   GET          /api/restaurant/overview
 *   GET/PUT      /api/restaurant/settings
 *   PUT          /api/restaurant/settings/notifications
 *   GET          /api/restaurant/notifications/log
 *   POST         /api/restaurant/notifications/test
 *   GET          /api/restaurant/menu
 *   POST         /api/restaurant/menu/categories        PATCH/DELETE …/[id]
 *   POST         /api/restaurant/menu/items             PATCH/DELETE …/[id]
 *   PATCH        /api/restaurant/menu/items/[id]/availability
 *   POST         /api/restaurant/menu/upload            item photo
 *   GET/POST     /api/restaurant/tables                 PATCH/DELETE …/[id]
 *   POST         /api/restaurant/tables/bulk
 *   PATCH        /api/restaurant/tables/[id]/status
 *   POST         /api/restaurant/tables/[id]/regenerate
 *   GET          /api/restaurant/qr-codes
 *   GET/POST     /api/restaurant/orders                 GET …/[id]
 *   PATCH        /api/restaurant/orders/[id]/status
 *   PATCH        /api/restaurant/orders/[id]/discount
 *   POST         /api/restaurant/orders/[id]/payments
 *   POST         /api/restaurant/orders/[id]/payments/[paymentId]/refund
 *   GET          /api/restaurant/payments
 *   GET          /api/restaurant/requests               PATCH …/[id]
 *   POST         /api/restaurant/requests/resolve-all
 *   GET          /api/restaurant/feedback
 *   GET          /api/restaurant/analytics
 *
 * Guest (public, token-keyed, rate limited):
 *   GET  /api/restaurant/public/tables/[token]
 *   POST /api/restaurant/public/tables/[token]/orders
 *   POST /api/restaurant/public/tables/[token]/requests
 *   GET  /api/restaurant/public/orders/[token]
 *   POST /api/restaurant/public/orders/[token]/feedback
 */

import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { saveUploadedFile } from '@/lib/local-storage';
import { NOTIFICATION_EVENTS } from '@/lib/restaurant/constants';
import { createHandler, NotFoundError, ValidationError, type AuthContext, type TenantDb } from '../kernel';
import { requestOrigin } from '../site-origin';
import { analyticsSchema, restaurantOverview, salesAnalytics } from '../services/restaurant/analytics.service';
import { assertRestaurant, normalizePhone } from '../services/restaurant/common';
import { feedbackListSchema, listFeedback, listNotificationLog, listRequests, requestListSchema, requestStatusSchema, resolveAllRequests, updateRequestStatus } from '../services/restaurant/floor.service';
import { sendTestNotification } from '../services/restaurant/notify.service';
import {
  discountSchema, getOrder, listOrders, listPayments, orderListSchema, paymentListSchema, paymentSchema, placeOrder, recordPayment, refundPayment, setOrderDiscount, staffOrderSchema, statusSchema, updateOrderStatus,
} from '../services/restaurant/order.service';
import { feedbackSchema, guestRequest, guestRequestSchema, placeOrderSchema, placeTableOrder, submitFeedback, tableMenu, tokenParams, trackOrder } from '../services/restaurant/public.service';
import {
  availabilitySchema, bulkTablesSchema, categorySchema, createCategory, createMenuItem, createTable, createTablesBulk, deleteCategory, deleteMenuItem, deleteTable, getMenu, getSettings, listTables,
  menuItemSchema, notificationSettingsSchema, regenerateTableQr, setItemAvailability, setTableStatus, settingsSchema, tableQrCodes, tableSchema, tableStatusSchema, updateCategory, updateMenuItem,
  updateNotificationSettings, updateSettings, updateTable,
} from '../services/restaurant/setup.service';

const idParams = z.object({ id: z.string().uuid() });
const paymentParams = z.object({ id: z.string().uuid(), paymentId: z.string().uuid() });
const loose = z.any();
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Input<P, Q, B> = { ctx: AuthContext; db: TenantDb; params: P; query: Q; body: B; request: NextRequest };

/** A tenant route that only restaurant accounts may call. */
function restaurantRoute<P = undefined, Q = undefined, B = undefined>(config: {
  operation: string;
  params?: z.ZodType<P, z.ZodTypeDef, unknown>;
  query?: z.ZodType<Q, z.ZodTypeDef, unknown>;
  body?: z.ZodType<B, z.ZodTypeDef, unknown>;
  status?: number;
  message?: string;
  rateLimit?: { limit: number; windowMs: number };
  handle: (input: Input<P, Q, B>) => Promise<unknown>;
}) {
  return createHandler<unknown, 'tenant', P, Q, B>({
    operation: `restaurant.${config.operation}`,
    auth: 'tenant',
    params: config.params,
    query: config.query,
    body: config.body,
    status: config.status,
    message: config.message,
    rateLimit: config.rateLimit,
    response: loose,
    async handle(input) {
      await assertRestaurant(input.ctx);
      return config.handle(input as Input<P, Q, B>);
    },
  });
}

const ipKey = (scope: string) => ({ request }: { request: Request }) =>
  `restaurant-public:${scope}:${(request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'}`;

export const restaurantController = {
  overview: restaurantRoute({ operation: 'overview', handle: ({ db }) => restaurantOverview(db) }),
  analytics: restaurantRoute({ operation: 'analytics', query: analyticsSchema, handle: ({ db, query }) => salesAnalytics(db, query) }),

  // settings & notifications
  settings: restaurantRoute({ operation: 'settings.get', handle: ({ db }) => getSettings(db) }),
  updateSettings: restaurantRoute({ operation: 'settings.update', body: settingsSchema, message: 'Settings saved.', handle: ({ db, body }) => updateSettings(db, body) }),
  updateNotificationSettings: restaurantRoute({ operation: 'notifications.update', body: notificationSettingsSchema, message: 'Notification settings saved.', handle: ({ db, body }) => updateNotificationSettings(db, body) }),
  notificationLog: restaurantRoute({ operation: 'notifications.log', handle: ({ db }) => listNotificationLog(db) }),
  testNotification: restaurantRoute({
    operation: 'notifications.test',
    body: z.object({ event: z.enum(NOTIFICATION_EVENTS), to: z.string().trim().max(20) }),
    rateLimit: { limit: 10, windowMs: 60_000 },
    async handle({ ctx, body }) {
      const to = normalizePhone(body.to);
      if (!to) throw new ValidationError('Enter a valid WhatsApp number.');
      return sendTestNotification(ctx.tenantId, body.event, to);
    },
  }),

  // menu
  menu: restaurantRoute({ operation: 'menu.get', handle: ({ db }) => getMenu(db) }),
  createCategory: restaurantRoute({ operation: 'menu.category.create', body: categorySchema, status: 201, message: 'Category added.', handle: ({ db, body }) => createCategory(db, body) }),
  updateCategory: restaurantRoute({ operation: 'menu.category.update', params: idParams, body: categorySchema, message: 'Category saved.', handle: ({ db, params, body }) => updateCategory(db, params.id, body) }),
  deleteCategory: restaurantRoute({ operation: 'menu.category.delete', params: idParams, message: 'Category deleted.', handle: ({ db, params }) => deleteCategory(db, params.id) }),
  createItem: restaurantRoute({ operation: 'menu.item.create', body: menuItemSchema, status: 201, message: 'Item added.', handle: ({ db, body }) => createMenuItem(db, body) }),
  updateItem: restaurantRoute({ operation: 'menu.item.update', params: idParams, body: menuItemSchema, message: 'Item saved.', handle: ({ db, params, body }) => updateMenuItem(db, params.id, body) }),
  deleteItem: restaurantRoute({ operation: 'menu.item.delete', params: idParams, message: 'Item deleted.', handle: ({ db, params }) => deleteMenuItem(db, params.id) }),
  itemAvailability: restaurantRoute({ operation: 'menu.item.availability', params: idParams, body: availabilitySchema, handle: ({ db, params, body }) => setItemAvailability(db, params.id, body.isAvailable) }),
  uploadImage: restaurantRoute({
    operation: 'menu.upload',
    rateLimit: { limit: 30, windowMs: 60_000 },
    async handle({ request }) {
      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File)) throw new ValidationError('Choose an image to upload.');
      if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) throw new ValidationError('Use a PNG, JPG or WebP image.');
      if (file.size > MAX_IMAGE_BYTES) throw new ValidationError('Images must be 5 MB or smaller.');
      const { url } = await saveUploadedFile(file, 'images');
      return { url };
    },
  }),

  // tables & QR codes
  tables: restaurantRoute({ operation: 'tables.list', handle: ({ db, request }) => listTables(db, requestOrigin(request)) }),
  createTable: restaurantRoute({ operation: 'tables.create', body: tableSchema, status: 201, message: 'Table added.', handle: ({ db, body }) => createTable(db, body) }),
  createTablesBulk: restaurantRoute({ operation: 'tables.bulk', body: bulkTablesSchema, status: 201, handle: ({ db, body }) => createTablesBulk(db, body) }),
  updateTable: restaurantRoute({ operation: 'tables.update', params: idParams, body: tableSchema, message: 'Table saved.', handle: ({ db, params, body }) => updateTable(db, params.id, body) }),
  deleteTable: restaurantRoute({ operation: 'tables.delete', params: idParams, message: 'Table deleted.', handle: ({ db, params }) => deleteTable(db, params.id) }),
  tableStatus: restaurantRoute({ operation: 'tables.status', params: idParams, body: tableStatusSchema, handle: ({ db, params, body }) => setTableStatus(db, params.id, body.status) }),
  regenerateQr: restaurantRoute({ operation: 'tables.regenerate', params: idParams, message: 'New QR code created. Reprint it for this table.', handle: ({ db, params }) => regenerateTableQr(db, params.id) }),
  qrCodes: restaurantRoute({ operation: 'qr.list', handle: ({ db, request }) => tableQrCodes(db, requestOrigin(request)) }),

  // orders & payments
  orders: restaurantRoute({ operation: 'orders.list', query: orderListSchema, handle: ({ db, query }) => listOrders(db, query) }),
  order: restaurantRoute({ operation: 'orders.get', params: idParams, handle: ({ db, params }) => getOrder(db, params.id) }),
  createOrder: restaurantRoute({
    operation: 'orders.create',
    body: staffOrderSchema,
    status: 201,
    message: 'Order created.',
    async handle({ ctx, db, body, request }) {
      let table: { id: string; name: string } | null = null;
      if (body.tableId) {
        table = await db.restaurantTable.findFirst({ where: { id: body.tableId }, select: { id: true, name: true } });
        if (!table) throw new NotFoundError('Table');
      }
      return placeOrder({ tenantId: ctx.tenantId, source: 'staff', orderType: body.orderType, table, body, discount: body.discount, origin: requestOrigin(request) });
    },
  }),
  orderStatus: restaurantRoute({ operation: 'orders.status', params: idParams, body: statusSchema, handle: ({ db, params, body, request }) => updateOrderStatus(db, params.id, body, requestOrigin(request)) }),
  orderDiscount: restaurantRoute({ operation: 'orders.discount', params: idParams, body: discountSchema, message: 'Discount applied.', handle: ({ db, params, body }) => setOrderDiscount(db, params.id, body.discount) }),
  recordPayment: restaurantRoute({ operation: 'orders.payment', params: idParams, body: paymentSchema, status: 201, message: 'Payment recorded.', handle: ({ ctx, db, params, body }) => recordPayment(db, params.id, body, ctx.userId) }),
  refundPayment: restaurantRoute({ operation: 'orders.refund', params: paymentParams, message: 'Payment marked refunded.', handle: ({ db, params }) => refundPayment(db, params.id, params.paymentId) }),
  payments: restaurantRoute({ operation: 'payments.list', query: paymentListSchema, handle: ({ db, query }) => listPayments(db, query) }),

  // floor
  requests: restaurantRoute({ operation: 'requests.list', query: requestListSchema, handle: ({ db, query }) => listRequests(db, query) }),
  requestStatus: restaurantRoute({ operation: 'requests.status', params: idParams, body: requestStatusSchema, handle: ({ db, params, body }) => updateRequestStatus(db, params.id, body.status) }),
  resolveAllRequests: restaurantRoute({ operation: 'requests.resolveAll', handle: ({ db }) => resolveAllRequests(db) }),
  feedback: restaurantRoute({ operation: 'feedback.list', query: feedbackListSchema, handle: ({ db, query }) => listFeedback(db, query) }),

  // guest (public)
  publicTable: createHandler({ operation: 'restaurant.public.table', auth: 'public', params: tokenParams, response: loose, rateLimit: { limit: 120, windowMs: 60_000, key: ipKey('read') as never }, handle: ({ params }) => tableMenu(params.token) }),
  publicOrder: createHandler({
    operation: 'restaurant.public.order',
    auth: 'public',
    params: tokenParams,
    body: placeOrderSchema,
    response: loose,
    status: 201,
    rateLimit: { limit: 10, windowMs: 60_000, key: ipKey('order') as never },
    handle: ({ params, body, request }) => placeTableOrder(params.token, body, requestOrigin(request)),
  }),
  publicRequest: createHandler({ operation: 'restaurant.public.request', auth: 'public', params: tokenParams, body: guestRequestSchema, response: loose, status: 201, rateLimit: { limit: 12, windowMs: 60_000, key: ipKey('request') as never }, handle: ({ params, body }) => guestRequest(params.token, body) }),
  publicTrack: createHandler({ operation: 'restaurant.public.track', auth: 'public', params: tokenParams, response: loose, rateLimit: { limit: 120, windowMs: 60_000, key: ipKey('read') as never }, handle: ({ params }) => trackOrder(params.token) }),
  publicFeedback: createHandler({ operation: 'restaurant.public.feedback', auth: 'public', params: tokenParams, body: feedbackSchema, response: loose, status: 201, rateLimit: { limit: 5, windowMs: 60_000, key: ipKey('feedback') as never }, handle: ({ params, body }) => submitFeedback(params.token, body) }),
};
