import { OrderTracker } from "@/components/restaurant/guest/order-tracker";

/** A guest's order: live status, bill, UPI payment and feedback. */
export default async function DineOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <OrderTracker token={token} />;
}
