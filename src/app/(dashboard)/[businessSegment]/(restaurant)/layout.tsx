import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { RESTAURANT_SEGMENT } from "@/lib/restaurant/constants";

/**
 * Restaurant-only pages (Live Orders, Kitchen Display, Tables, QR Codes,
 * Menu, Payments, Sales, Feedback, WhatsApp Notifications, Settings).
 * They live under the shared `[businessSegment]` route, so any other
 * segment (/beauty/orders, /wellness/kitchen…) gets a 404.
 */
export default async function RestaurantOnlyLayout({ children, params }: { children: ReactNode; params: Promise<{ businessSegment: string }> }) {
  const { businessSegment } = await params;
  if (businessSegment !== RESTAURANT_SEGMENT) notFound();
  return children;
}
