/**
 * Restaurant module: settings, menu (categories + items) and tables.
 * Dashboard-side; every call goes through the tenant-scoped client.
 */

import QRCode from 'qrcode';
import { z } from 'zod';

import { DIET_TYPES, NOTIFICATION_EVENTS, PAYMENT_METHODS, TABLE_STATUSES } from '@/lib/restaurant/constants';
import { ConflictError, NotFoundError, scoped, type TenantDb } from '../../kernel';
import { emitRestaurant, newPublicToken, normalizePhone, num, toSettingsDto } from './common';

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v ? v : null));

// ── settings ───────────────────────────────────────────────────────

export const settingsSchema = z.object({
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default('INR'),
  taxPercent: z.coerce.number().min(0).max(100).default(0),
  serviceChargePercent: z.coerce.number().min(0).max(100).default(0),
  orderingEnabled: z.boolean().default(true),
  requireCustomerPhone: z.boolean().default(false),
  autoAcceptOrders: z.boolean().default(false),
  paymentMethods: z.array(z.enum(PAYMENT_METHODS)).min(1).max(PAYMENT_METHODS.length),
  upiId: optText(120).refine((v) => !v || /^[\w.\-]{2,}@[\w.\-]{2,}$/.test(v), 'Enter a valid UPI ID, e.g. cafe@okhdfcbank'),
  upiPayeeName: optText(120),
  googleReviewUrl: optText(500).refine((v) => !v || /^https:\/\//i.test(v), 'Use a full https:// link'),
  welcomeMessage: optText(500),
  feedbackEnabled: z.boolean().default(true),
});
export type SettingsBody = z.infer<typeof settingsSchema>;

export const notificationSettingsSchema = z.object({
  notifyCustomerWhatsapp: z.boolean(),
  notifyStaffWhatsapp: z.boolean(),
  staffNotifyNumbers: z.array(z.string().trim().max(20)).max(10),
  notificationTemplates: z.record(z.enum(NOTIFICATION_EVENTS), z.object({ enabled: z.boolean(), text: text(1000).min(1) })),
});
export type NotificationSettingsBody = z.infer<typeof notificationSettingsSchema>;

export async function getSettings(db: TenantDb) {
  return toSettingsDto(await db.restaurantSettings.findFirst({}));
}

async function upsertSettings(db: TenantDb, data: Record<string, unknown>) {
  const existing = await db.restaurantSettings.findFirst({ select: { id: true } });
  const row = existing
    ? await db.restaurantSettings.update({ where: { id: existing.id }, data })
    : await db.restaurantSettings.create({ data: scoped(data) });
  return toSettingsDto(row);
}

export function updateSettings(db: TenantDb, body: SettingsBody) {
  return upsertSettings(db, { ...body, paymentMethods: [...new Set(body.paymentMethods)] });
}

export function updateNotificationSettings(db: TenantDb, body: NotificationSettingsBody) {
  const numbers = [...new Set(body.staffNotifyNumbers.map(normalizePhone).filter((n): n is string => Boolean(n)))];
  return upsertSettings(db, {
    notifyCustomerWhatsapp: body.notifyCustomerWhatsapp,
    notifyStaffWhatsapp: body.notifyStaffWhatsapp,
    staffNotifyNumbers: numbers,
    notificationTemplates: body.notificationTemplates,
  });
}

// ── menu ───────────────────────────────────────────────────────────

export const categorySchema = z.object({
  name: text(80).min(1, 'Category name is required'),
  description: optText(300),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const menuItemSchema = z.object({
  name: text(120).min(1, 'Item name is required'),
  description: optText(1000),
  categoryId: z.string().uuid().nullish().transform((v) => v ?? null),
  price: z.coerce.number().min(0).max(9_999_999),
  imageUrl: optText(500).refine((v) => !v || /^(https:\/\/|\/api\/uploads\/)/i.test(v), 'Use an https:// image link'),
  dietType: z.enum(DIET_TYPES).default('veg'),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  prepMinutes: z.coerce.number().int().min(0).max(600).nullish().transform((v) => v ?? null),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});
export type MenuItemBody = z.infer<typeof menuItemSchema>;

export const availabilitySchema = z.object({ isAvailable: z.boolean() });

const itemDto = (i: { id: string; name: string; description: string | null; categoryId: string | null; price: unknown; imageUrl: string | null; dietType: string; isAvailable: boolean; isFeatured: boolean; prepMinutes: number | null; sortOrder: number }) => ({
  id: i.id,
  name: i.name,
  description: i.description,
  categoryId: i.categoryId,
  price: num(i.price as never),
  imageUrl: i.imageUrl,
  dietType: i.dietType,
  isAvailable: i.isAvailable,
  isFeatured: i.isFeatured,
  prepMinutes: i.prepMinutes,
  sortOrder: i.sortOrder,
});

export async function getMenu(db: TenantDb) {
  const [categories, items] = await Promise.all([
    db.restaurantMenuCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    db.restaurantMenuItem.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
  ]);
  return {
    categories: categories.map((c) => ({ id: c.id, name: c.name, description: c.description, sortOrder: c.sortOrder, isActive: c.isActive, itemCount: items.filter((i) => i.categoryId === c.id).length })),
    items: items.map(itemDto),
  };
}

export async function createCategory(db: TenantDb, body: z.infer<typeof categorySchema>) {
  const c = await db.restaurantMenuCategory.create({ data: scoped(body) });
  emitRestaurant(c.tenantId, 'menu');
  return c;
}

export async function updateCategory(db: TenantDb, id: string, body: z.infer<typeof categorySchema>) {
  const found = await db.restaurantMenuCategory.findFirst({ where: { id }, select: { id: true, tenantId: true } });
  if (!found) throw new NotFoundError('Category');
  const c = await db.restaurantMenuCategory.update({ where: { id }, data: body });
  emitRestaurant(found.tenantId, 'menu');
  return c;
}

/** Items in the category stay on the menu, uncategorised. */
export async function deleteCategory(db: TenantDb, id: string) {
  const found = await db.restaurantMenuCategory.findFirst({ where: { id }, select: { id: true, tenantId: true } });
  if (!found) throw new NotFoundError('Category');
  await db.restaurantMenuItem.updateMany({ where: { categoryId: id }, data: { categoryId: null } });
  await db.restaurantMenuCategory.delete({ where: { id } });
  emitRestaurant(found.tenantId, 'menu');
  return { id };
}

async function assertCategory(db: TenantDb, categoryId: string | null) {
  if (categoryId && !(await db.restaurantMenuCategory.findFirst({ where: { id: categoryId }, select: { id: true } }))) throw new NotFoundError('Category');
}

export async function createMenuItem(db: TenantDb, body: MenuItemBody) {
  await assertCategory(db, body.categoryId);
  const i = await db.restaurantMenuItem.create({ data: scoped(body) });
  emitRestaurant(i.tenantId, 'menu');
  return itemDto(i);
}

export async function updateMenuItem(db: TenantDb, id: string, body: MenuItemBody) {
  if (!(await db.restaurantMenuItem.findFirst({ where: { id }, select: { id: true } }))) throw new NotFoundError('Menu item');
  await assertCategory(db, body.categoryId);
  const i = await db.restaurantMenuItem.update({ where: { id }, data: body });
  emitRestaurant(i.tenantId, 'menu');
  return itemDto(i);
}

export async function setItemAvailability(db: TenantDb, id: string, isAvailable: boolean) {
  if (!(await db.restaurantMenuItem.findFirst({ where: { id }, select: { id: true } }))) throw new NotFoundError('Menu item');
  const i = await db.restaurantMenuItem.update({ where: { id }, data: { isAvailable } });
  emitRestaurant(i.tenantId, 'menu');
  return itemDto(i);
}

/** Past orders keep their item snapshots (name, price). */
export async function deleteMenuItem(db: TenantDb, id: string) {
  const found = await db.restaurantMenuItem.findFirst({ where: { id }, select: { id: true, tenantId: true } });
  if (!found) throw new NotFoundError('Menu item');
  await db.restaurantMenuItem.delete({ where: { id } });
  emitRestaurant(found.tenantId, 'menu');
  return { id };
}

// ── tables ─────────────────────────────────────────────────────────

export const tableSchema = z.object({
  name: text(60).min(1, 'Table name is required'),
  area: optText(60),
  seats: z.coerce.number().int().min(1).max(100).default(4),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});
export const bulkTablesSchema = z.object({
  prefix: text(40).default('Table'),
  from: z.coerce.number().int().min(1).max(999),
  to: z.coerce.number().int().min(1).max(999),
  area: optText(60),
  seats: z.coerce.number().int().min(1).max(100).default(4),
}).refine((b) => b.to >= b.from && b.to - b.from < 100, { message: 'Add at most 100 tables at a time.' });
export const tableStatusSchema = z.object({ status: z.enum(TABLE_STATUSES) });

/** Public table page URL for a QR token. */
export const tableUrl = (origin: string, token: string) => `${origin}/dine/${token}`;

export async function listTables(db: TenantDb, origin: string) {
  const [tables, active] = await Promise.all([
    db.restaurantTable.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    db.restaurantOrder.groupBy({ by: ['tableId'], where: { status: { in: ['placed', 'accepted', 'preparing', 'ready', 'served'] }, tableId: { not: null } }, _count: { _all: true }, _sum: { total: true } }),
  ]);
  const byTable = new Map(active.map((a) => [a.tableId, a]));
  return tables.map((t) => ({
    id: t.id,
    name: t.name,
    area: t.area,
    seats: t.seats,
    status: t.status,
    isActive: t.isActive,
    sortOrder: t.sortOrder,
    url: tableUrl(origin, t.qrToken),
    activeOrders: byTable.get(t.id)?._count._all ?? 0,
    openAmount: num(byTable.get(t.id)?._sum.total ?? 0),
  }));
}

async function nameTaken(db: TenantDb, name: string, exceptId?: string) {
  return Boolean(await db.restaurantTable.findFirst({ where: { name, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } }));
}

export async function createTable(db: TenantDb, body: z.infer<typeof tableSchema>) {
  if (await nameTaken(db, body.name)) throw new ConflictError(`A table named "${body.name}" already exists.`);
  const t = await db.restaurantTable.create({ data: scoped({ ...body, qrToken: newPublicToken() }) });
  emitRestaurant(t.tenantId, 'table');
  return { id: t.id };
}

export async function createTablesBulk(db: TenantDb, body: z.infer<typeof bulkTablesSchema>) {
  const existing = new Set((await db.restaurantTable.findMany({ select: { name: true } })).map((t) => t.name.toLowerCase()));
  let created = 0;
  let tenantId: string | null = null;
  for (let n = body.from; n <= body.to; n += 1) {
    const name = `${body.prefix} ${n}`.trim();
    if (existing.has(name.toLowerCase())) continue;
    const t = await db.restaurantTable.create({ data: scoped({ name, area: body.area, seats: body.seats, sortOrder: n, qrToken: newPublicToken() }) });
    tenantId = t.tenantId;
    created += 1;
  }
  if (tenantId) emitRestaurant(tenantId, 'table');
  return { created, skipped: body.to - body.from + 1 - created };
}

export async function updateTable(db: TenantDb, id: string, body: z.infer<typeof tableSchema>) {
  if (!(await db.restaurantTable.findFirst({ where: { id }, select: { id: true } }))) throw new NotFoundError('Table');
  if (await nameTaken(db, body.name, id)) throw new ConflictError(`A table named "${body.name}" already exists.`);
  const t = await db.restaurantTable.update({ where: { id }, data: body });
  emitRestaurant(t.tenantId, 'table');
  return { id };
}

export async function setTableStatus(db: TenantDb, id: string, status: string) {
  if (!(await db.restaurantTable.findFirst({ where: { id }, select: { id: true } }))) throw new NotFoundError('Table');
  const t = await db.restaurantTable.update({ where: { id }, data: { status } });
  emitRestaurant(t.tenantId, 'table');
  return { id, status };
}

/** New QR token: printed codes for this table stop working. */
export async function regenerateTableQr(db: TenantDb, id: string) {
  if (!(await db.restaurantTable.findFirst({ where: { id }, select: { id: true } }))) throw new NotFoundError('Table');
  const t = await db.restaurantTable.update({ where: { id }, data: { qrToken: newPublicToken() } });
  emitRestaurant(t.tenantId, 'table');
  return { id };
}

/** Orders keep the table name they were placed at. */
export async function deleteTable(db: TenantDb, id: string) {
  const found = await db.restaurantTable.findFirst({ where: { id }, select: { id: true, tenantId: true } });
  if (!found) throw new NotFoundError('Table');
  await db.restaurantTable.delete({ where: { id } });
  emitRestaurant(found.tenantId, 'table');
  return { id };
}

export async function tableQrCodes(db: TenantDb, origin: string) {
  const tables = await db.restaurantTable.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  return Promise.all(
    tables.map(async (t) => {
      const url = tableUrl(origin, t.qrToken);
      const [png, svg] = await Promise.all([
        QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#0f172a', light: '#ffffff' } }),
        QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }),
      ]);
      return { id: t.id, name: t.name, area: t.area, url, png, svg };
    }),
  );
}
