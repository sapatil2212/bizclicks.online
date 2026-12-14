/**
 * Restaurant QR ordering & management: statuses, labels and defaults shared
 * by the restaurant API, its dashboard pages and the guest's table page.
 * Used only by the restaurant business segment.
 */

export const RESTAURANT_SEGMENT = 'restaurant';

export const ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'served', 'completed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Orders the kitchen and floor still work on. */
export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = ['placed', 'accepted', 'preparing', 'ready', 'served'];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'New',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  served: 'Served',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

/** What a guest sees for each status on the table page. */
export const ORDER_STATUS_GUEST_LABEL: Record<OrderStatus, string> = {
  placed: 'Order received',
  accepted: 'Accepted by the restaurant',
  preparing: 'Being prepared',
  ready: 'Ready to serve',
  served: 'Served. Enjoy your meal!',
  completed: 'Completed. Thank you!',
  cancelled: 'Cancelled',
};

/** Allowed next statuses. Any active order may also be cancelled. */
const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  placed: ['accepted', 'preparing', 'cancelled'],
  accepted: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'completed', 'cancelled'],
  served: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function canMoveOrder(from: string, to: string): boolean {
  return (NEXT[from as OrderStatus] ?? []).includes(to as OrderStatus);
}

/** The usual next step for the one-click "advance" button. */
export function nextOrderStatus(from: string): OrderStatus | null {
  const step: Partial<Record<OrderStatus, OrderStatus>> = { placed: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'served', served: 'completed' };
  return step[from as OrderStatus] ?? null;
}

export const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['cash', 'upi', 'card', 'online', 'other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = { cash: 'Cash', upi: 'UPI', card: 'Card', online: 'Online', other: 'Other' };
export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = ['cash', 'upi', 'card'];

export const TABLE_STATUSES = ['available', 'occupied', 'reserved', 'cleaning'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];
export const TABLE_STATUS_LABEL: Record<TableStatus, string> = { available: 'Available', occupied: 'Occupied', reserved: 'Reserved', cleaning: 'Cleaning' };

export const DIET_TYPES = ['veg', 'nonveg', 'egg', 'vegan'] as const;
export type DietType = (typeof DIET_TYPES)[number];
export const DIET_LABEL: Record<DietType, string> = { veg: 'Veg', nonveg: 'Non-veg', egg: 'Egg', vegan: 'Vegan' };

export const REQUEST_TYPES = ['waiter', 'bill', 'water', 'cleaning', 'other'] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];
export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  waiter: 'Call waiter',
  bill: 'Bill requested',
  water: 'Water',
  cleaning: 'Clean table',
  other: 'Other',
};
export const REQUEST_STATUSES = ['open', 'acknowledged', 'resolved'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** WhatsApp notification events. */
export const NOTIFICATION_EVENTS = ['order_placed', 'order_accepted', 'order_ready', 'order_completed', 'order_cancelled', 'staff_new_order', 'staff_request'] as const;
export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export interface NotificationTemplate {
  enabled: boolean;
  text: string;
}

export const NOTIFICATION_EVENT_META: Record<NotificationEvent, { label: string; audience: 'customer' | 'staff'; hint: string }> = {
  order_placed: { label: 'Order received', audience: 'customer', hint: 'Sent to the guest when an order is placed.' },
  order_accepted: { label: 'Order accepted', audience: 'customer', hint: 'Sent when the kitchen accepts the order.' },
  order_ready: { label: 'Order ready', audience: 'customer', hint: 'Sent when the order is ready to serve or collect.' },
  order_completed: { label: 'Thank you & feedback', audience: 'customer', hint: 'Sent when the order is completed, with the feedback link.' },
  order_cancelled: { label: 'Order cancelled', audience: 'customer', hint: 'Sent when an order is cancelled.' },
  staff_new_order: { label: 'New order alert', audience: 'staff', hint: 'Sent to staff numbers for every new order.' },
  staff_request: { label: 'Table request alert', audience: 'staff', hint: 'Sent to staff numbers when a table calls for service.' },
};

/** Placeholders: {{name}} {{restaurant}} {{order}} {{table}} {{total}} {{items}} {{link}} {{request}} {{reason}} */
export const DEFAULT_NOTIFICATION_TEMPLATES: Record<NotificationEvent, NotificationTemplate> = {
  order_placed: { enabled: true, text: 'Hi {{name}}, we have received your order #{{order}} at {{restaurant}} ({{table}}). Total: {{total}}. Track it here: {{link}}' },
  order_accepted: { enabled: true, text: 'Your order #{{order}} at {{restaurant}} has been accepted and is being prepared.' },
  order_ready: { enabled: true, text: 'Good news {{name}}! Your order #{{order}} is ready.' },
  order_completed: { enabled: true, text: 'Thank you for dining at {{restaurant}}, {{name}}! We would love your feedback: {{link}}' },
  order_cancelled: { enabled: true, text: 'Sorry {{name}}, your order #{{order}} at {{restaurant}} was cancelled. {{reason}}' },
  staff_new_order: { enabled: true, text: 'New order #{{order}} ({{table}}): {{items}}. Total {{total}}.' },
  staff_request: { enabled: true, text: '{{table}}: {{request}}' },
};

/** Merges stored templates over the defaults, ignoring anything malformed. */
export function resolveTemplates(stored: unknown): Record<NotificationEvent, NotificationTemplate> {
  const out = { ...DEFAULT_NOTIFICATION_TEMPLATES };
  if (!stored || typeof stored !== 'object') return out;
  for (const event of NOTIFICATION_EVENTS) {
    const t = (stored as Record<string, unknown>)[event];
    if (!t || typeof t !== 'object') continue;
    const { enabled, text } = t as { enabled?: unknown; text?: unknown };
    out[event] = {
      enabled: typeof enabled === 'boolean' ? enabled : out[event].enabled,
      text: typeof text === 'string' && text.trim() ? text.slice(0, 1000) : out[event].text,
    };
  }
  return out;
}

/** Fills {{placeholders}}; unknown ones become empty. Collapses doubled spaces. */
export function renderTemplate(text: string, vars: Record<string, string | number | null | undefined>): string {
  return text
    .replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => {
      const v = vars[key];
      return v === null || v === undefined ? '' : String(v);
    })
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
