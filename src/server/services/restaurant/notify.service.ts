/**
 * Restaurant module: WhatsApp notifications to guests and staff.
 *
 * Best-effort: a failed send never fails the order. Every attempt is
 * logged in RestaurantNotificationLog so the WhatsApp Notifications page
 * shows what went out. Free-form WhatsApp text only reaches numbers that
 * messaged the business in the last 24 hours (Meta's rule); the guest's
 * table page offers a "Get updates on WhatsApp" button that opens that
 * window.
 *
 * systemDb: runs from public (guest) and dashboard contexts with an
 * explicit tenantId on every query.
 */

import { renderTemplate, REQUEST_TYPE_LABEL, type NotificationEvent, type RequestType } from '@/lib/restaurant/constants';
import { formatMoney } from '@/lib/restaurant/pricing';
import { getLogger, systemDb } from '../../kernel';
import { notifyTenant, sendTenantText } from '../booking-notify';
import { loadSettings, restaurantIdentity, type RestaurantSettingsDto } from './common';

const log = getLogger('restaurant.notify');

export interface NotifyOrder {
  id: string;
  orderNumber: number;
  tableName: string | null;
  orderType: string;
  customerName: string | null;
  customerPhone: string | null;
  contactId: string | null;
  total: number;
  trackingToken: string;
  cancelReason?: string | null;
  items: Array<{ name: string; quantity: number }>;
}

async function deliver(input: {
  tenantId: string;
  event: NotificationEvent;
  audience: 'customer' | 'staff';
  to: string;
  message: string;
  orderId?: string | null;
  contactId?: string | null;
}): Promise<boolean> {
  let sent = false;
  let error: string | null = null;
  try {
    sent = await sendTenantText(input.tenantId, input.to, input.message, input.contactId ?? undefined);
    if (!sent) error = 'Not delivered: WhatsApp not connected, or the number has not messaged you in the last 24 hours.';
  } catch (e) {
    error = e instanceof Error ? e.message.slice(0, 300) : 'Send failed';
  }
  await systemDb.restaurantNotificationLog
    .create({
      data: {
        tenantId: input.tenantId,
        orderId: input.orderId ?? null,
        event: input.event,
        audience: input.audience,
        recipient: input.to,
        status: sent ? 'sent' : 'failed',
        error,
        message: input.message,
      },
    })
    .catch((e) => log.warn('notification log write failed', { err: e }));
  return sent;
}

function orderVars(order: NotifyOrder, settings: RestaurantSettingsDto, restaurant: string, origin: string | null) {
  return {
    name: order.customerName || 'there',
    restaurant,
    order: order.orderNumber,
    table: order.tableName || (order.orderType === 'takeaway' ? 'Takeaway' : 'Counter'),
    total: formatMoney(order.total, settings.currency),
    items: order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ').slice(0, 600),
    link: origin ? `${origin}/dine/order/${order.trackingToken}` : '',
    reason: order.cancelReason ? `Reason: ${order.cancelReason}` : '',
  };
}

/** Guest message for an order event, if enabled and the guest left a number. */
export async function notifyGuest(tenantId: string, event: Extract<NotificationEvent, `order_${string}`>, order: NotifyOrder, origin: string | null): Promise<void> {
  try {
    if (!order.customerPhone) return;
    const settings = await loadSettings(tenantId);
    const tpl = settings.notificationTemplates[event];
    if (!settings.notifyCustomerWhatsapp || !tpl.enabled) return;
    if (event === 'order_completed' && !settings.feedbackEnabled && tpl.text.includes('{{link}}')) return;
    const { name } = await restaurantIdentity(tenantId);
    const message = renderTemplate(tpl.text, orderVars(order, settings, name, origin));
    await deliver({ tenantId, event, audience: 'customer', to: order.customerPhone, message, orderId: order.id, contactId: order.contactId });
  } catch (e) {
    log.warn('guest notification failed', { tenantId, event, err: e });
  }
}

/** New-order alert: dashboard bell for everyone, WhatsApp to staff numbers if enabled. */
export async function notifyStaffNewOrder(tenantId: string, order: NotifyOrder, origin: string | null): Promise<void> {
  try {
    const settings = await loadSettings(tenantId);
    const where = order.tableName || (order.orderType === 'takeaway' ? 'Takeaway' : 'Counter');
    notifyTenant(tenantId, { type: 'booking', title: `New order #${order.orderNumber} · ${where}`, body: `${order.items.length} item(s) · ${formatMoney(order.total, settings.currency)}`, href: '/restaurant/orders' });
    const tpl = settings.notificationTemplates.staff_new_order;
    if (!settings.notifyStaffWhatsapp || !tpl.enabled || !settings.staffNotifyNumbers.length) return;
    const { name } = await restaurantIdentity(tenantId);
    const message = renderTemplate(tpl.text, orderVars(order, settings, name, origin));
    for (const to of settings.staffNotifyNumbers) await deliver({ tenantId, event: 'staff_new_order', audience: 'staff', to, message, orderId: order.id });
  } catch (e) {
    log.warn('staff order notification failed', { tenantId, err: e });
  }
}

/** Table request alert (waiter, bill, water…). */
export async function notifyStaffRequest(tenantId: string, input: { tableName: string | null; type: RequestType; note: string | null }): Promise<void> {
  try {
    const label = REQUEST_TYPE_LABEL[input.type] ?? input.type;
    const where = input.tableName || 'A guest';
    notifyTenant(tenantId, { type: 'system', title: `${where}: ${label}`, body: input.note ?? undefined, href: '/restaurant/requests' });
    const settings = await loadSettings(tenantId);
    const tpl = settings.notificationTemplates.staff_request;
    if (!settings.notifyStaffWhatsapp || !tpl.enabled || !settings.staffNotifyNumbers.length) return;
    const message = renderTemplate(tpl.text, { table: where, request: input.note ? `${label} (${input.note})` : label });
    for (const to of settings.staffNotifyNumbers) await deliver({ tenantId, event: 'staff_request', audience: 'staff', to, message });
  } catch (e) {
    log.warn('staff request notification failed', { tenantId, err: e });
  }
}

/** "Send test" from the WhatsApp Notifications page. */
export async function sendTestNotification(tenantId: string, event: NotificationEvent, to: string): Promise<{ sent: boolean; message: string }> {
  const settings = await loadSettings(tenantId);
  const { name } = await restaurantIdentity(tenantId);
  const sample: NotifyOrder = {
    id: 'test',
    orderNumber: 101,
    tableName: 'Table 4',
    orderType: 'dine_in',
    customerName: 'Guest',
    customerPhone: to,
    contactId: null,
    total: 640,
    trackingToken: 'sample',
    cancelReason: 'Item unavailable',
    items: [{ name: 'Paneer Tikka', quantity: 1 }, { name: 'Butter Naan', quantity: 2 }],
  };
  const vars = { ...orderVars(sample, settings, name, null), link: '(order link)', request: 'Call waiter' };
  const message = `[Test] ${renderTemplate(settings.notificationTemplates[event].text, vars)}`;
  const audience = event.startsWith('staff_') ? 'staff' : 'customer';
  const sent = await deliver({ tenantId, event, audience, to, message });
  return { sent, message };
}
