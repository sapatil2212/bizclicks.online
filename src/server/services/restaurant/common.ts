/**
 * Restaurant module: shared helpers for the restaurant services.
 *
 * Every restaurant API refuses tenants outside the restaurant segment, so
 * the module never runs for (or writes data on behalf of) other business
 * types, even if one calls its URLs directly.
 */

import { randomBytes } from 'crypto';
import type { Prisma } from '@prisma/client';

import { getBusinessSegment } from '@/lib/business/terminology';
import { DEFAULT_PAYMENT_METHODS, PAYMENT_METHODS, RESTAURANT_SEGMENT, resolveTemplates, type PaymentMethod } from '@/lib/restaurant/constants';
import { ForbiddenError, systemDb, type AuthContext } from '../../kernel';
import { emitToTenant } from '../../realtime/inbox-events';

export const RESTAURANT_ONLY_MESSAGE = 'Restaurant features are available only for restaurant accounts.';

/** Throws unless the signed-in account is a restaurant. */
export async function assertRestaurant(ctx: AuthContext): Promise<void> {
  // systemDb: one read of the caller's own profile row, keyed by the session's userId.
  const profile = await systemDb.profile.findUnique({ where: { userId: ctx.userId }, select: { businessType: true, tenantId: true } });
  if (!profile || profile.tenantId !== ctx.tenantId || getBusinessSegment(profile.businessType) !== RESTAURANT_SEGMENT) {
    throw new ForbiddenError(RESTAURANT_ONLY_MESSAGE);
  }
}

/** Unguessable public key for table QR codes and order-tracking links. */
export function newPublicToken(): string {
  return randomBytes(15).toString('base64url'); // 20 chars
}

export const num = (d: Prisma.Decimal | number | string | null | undefined): number => (d === null || d === undefined ? 0 : Number(d));

/** Pushes a "something changed" ping to the tenant's dashboards (orders, requests, tables). */
export function emitRestaurant(tenantId: string, kind: 'order' | 'request' | 'table' | 'menu' | 'payment' | 'feedback', data: Record<string, unknown> = {}): void {
  emitToTenant(tenantId, 'restaurant:changed', { kind, ...data, at: new Date().toISOString() });
}

export interface RestaurantSettingsDto {
  currency: string;
  taxPercent: number;
  serviceChargePercent: number;
  orderingEnabled: boolean;
  requireCustomerPhone: boolean;
  autoAcceptOrders: boolean;
  paymentMethods: PaymentMethod[];
  upiId: string | null;
  upiPayeeName: string | null;
  googleReviewUrl: string | null;
  welcomeMessage: string | null;
  feedbackEnabled: boolean;
  notifyCustomerWhatsapp: boolean;
  notifyStaffWhatsapp: boolean;
  staffNotifyNumbers: string[];
  notificationTemplates: ReturnType<typeof resolveTemplates>;
}

type SettingsRow = Prisma.RestaurantSettingsGetPayload<object>;

export function toSettingsDto(row: SettingsRow | null): RestaurantSettingsDto {
  const methods = Array.isArray(row?.paymentMethods)
    ? (row.paymentMethods as unknown[]).filter((m): m is PaymentMethod => typeof m === 'string' && (PAYMENT_METHODS as readonly string[]).includes(m))
    : DEFAULT_PAYMENT_METHODS;
  const numbers = Array.isArray(row?.staffNotifyNumbers) ? (row.staffNotifyNumbers as unknown[]).filter((n): n is string => typeof n === 'string') : [];
  return {
    currency: row?.currency ?? 'INR',
    taxPercent: num(row?.taxPercent),
    serviceChargePercent: num(row?.serviceChargePercent),
    orderingEnabled: row?.orderingEnabled ?? true,
    requireCustomerPhone: row?.requireCustomerPhone ?? false,
    autoAcceptOrders: row?.autoAcceptOrders ?? false,
    paymentMethods: methods.length ? methods : DEFAULT_PAYMENT_METHODS,
    upiId: row?.upiId ?? null,
    upiPayeeName: row?.upiPayeeName ?? null,
    googleReviewUrl: row?.googleReviewUrl ?? null,
    welcomeMessage: row?.welcomeMessage ?? null,
    feedbackEnabled: row?.feedbackEnabled ?? true,
    notifyCustomerWhatsapp: row?.notifyCustomerWhatsapp ?? true,
    notifyStaffWhatsapp: row?.notifyStaffWhatsapp ?? false,
    staffNotifyNumbers: numbers,
    notificationTemplates: resolveTemplates(row?.notificationTemplates),
  };
}

/** Settings for a tenant (defaults when none saved yet). systemDb: callers pass an explicit tenantId. */
export async function loadSettings(tenantId: string): Promise<RestaurantSettingsDto> {
  return toSettingsDto(await systemDb.restaurantSettings.findUnique({ where: { tenantId } }));
}

/** Display name and WhatsApp number of the restaurant. systemDb: explicit tenantId. */
export async function restaurantIdentity(tenantId: string): Promise<{ name: string; whatsappNumber: string | null; logoUrl: string | null }> {
  const [biz, profile, tenant] = await Promise.all([
    systemDb.businessProfile.findFirst({ where: { tenantId }, select: { businessName: true, whatsappNumber: true, phone: true } }),
    systemDb.profile.findFirst({ where: { tenantId, businessName: { not: null } }, select: { businessName: true } }),
    systemDb.tenant.findUnique({ where: { id: tenantId }, select: { name: true } }),
  ]);
  const number = (biz?.whatsappNumber || biz?.phone || '').replace(/\D/g, '') || null;
  return { name: biz?.businessName || profile?.businessName || tenant?.name || 'Restaurant', whatsappNumber: number, logoUrl: null };
}

/** Indian 10-digit numbers get the 91 prefix; anything else is digits only. */
export function normalizePhone(raw: string | null | undefined): string | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}
