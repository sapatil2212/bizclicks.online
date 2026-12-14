import {
  BarChart3, BellRing, BookOpenText, Building, CalendarClock, ChefHat, CreditCard, HelpCircle, LayoutGrid,
  MessageSquareHeart, QrCode, Receipt, Settings2, Smartphone,
} from 'lucide-react';

export interface RestaurantNavItem {
  href: string;
  label: string;
  icon: typeof QrCode;
}

/**
 * Sidebar items shown only to restaurant tenants (the "Restaurant" section).
 * "Overview" is the shared /dashboard link, which renders the restaurant
 * dashboard for this segment.
 */
export const RESTAURANT_NAV_ITEMS: RestaurantNavItem[] = [
  { href: '/restaurant/orders', label: 'Live Orders', icon: Receipt },
  { href: '/restaurant/kitchen', label: 'Kitchen Display', icon: ChefHat },
  { href: '/restaurant/requests', label: 'Staff Requests', icon: BellRing },
  { href: '/restaurant/tables', label: 'Tables', icon: LayoutGrid },
  { href: '/restaurant/qr-codes', label: 'QR Codes', icon: QrCode },
  { href: '/restaurant/menu', label: 'Menu Management', icon: BookOpenText },
  { href: '/restaurant/payments', label: 'Payments', icon: CreditCard },
  { href: '/restaurant/sales', label: 'Sales & Analytics', icon: BarChart3 },
  { href: '/restaurant/feedback', label: 'Feedback & Reviews', icon: MessageSquareHeart },
  { href: '/restaurant/notifications', label: 'WhatsApp Notifications', icon: Smartphone },
  { href: '/restaurant/appointments', label: 'Table Reservations', icon: CalendarClock },
  { href: '/restaurant/setup', label: 'Restaurant Setup', icon: Building },
  { href: '/restaurant/faqs', label: 'AI Knowledge Base', icon: HelpCircle },
  { href: '/restaurant/configuration', label: 'Restaurant Settings', icon: Settings2 },
];

/** Header titles for the restaurant pages. */
export const RESTAURANT_PAGE_TITLES: Record<string, string> = Object.fromEntries(
  RESTAURANT_NAV_ITEMS.map((i) => [i.href, i.label]),
);
