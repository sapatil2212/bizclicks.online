/** Client-side shapes of the restaurant API responses. */

import type { NotificationEvent, NotificationTemplate, PaymentMethod } from '@/lib/restaurant/constants';

export interface Settings {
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
  notificationTemplates: Record<NotificationEvent, NotificationTemplate>;
}

export interface OrderItem {
  id: string;
  menuItemId: string | null;
  name: string;
  dietType: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  notes: string | null;
}

export interface Order {
  id: string;
  orderNumber: number;
  tableId: string | null;
  tableName: string | null;
  source: string;
  orderType: string;
  customerName: string | null;
  customerPhone: string | null;
  status: string;
  paymentStatus: string;
  subtotal: number;
  taxAmount: number;
  serviceCharge: number;
  discount: number;
  total: number;
  amountPaid: number;
  balance: number;
  notes: string | null;
  cancelReason: string | null;
  trackingToken: string;
  createdAt: string;
  acceptedAt: string | null;
  readyAt: string | null;
  servedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  items: OrderItem[];
  payments: Array<{ id: string; amount: number; method: string; reference: string | null; status: string; notes: string | null; createdAt: string }>;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  itemCount: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  price: number;
  imageUrl: string | null;
  dietType: string;
  isAvailable: boolean;
  isFeatured: boolean;
  prepMinutes: number | null;
  sortOrder: number;
}

export interface MenuData {
  categories: MenuCategory[];
  items: MenuItem[];
}

export interface TableRow {
  id: string;
  name: string;
  area: string | null;
  seats: number;
  status: string;
  isActive: boolean;
  sortOrder: number;
  url: string;
  activeOrders: number;
  openAmount: number;
}

export interface StaffRequest {
  id: string;
  tableId: string | null;
  tableName: string | null;
  orderId: string | null;
  type: string;
  note: string | null;
  status: string;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}
