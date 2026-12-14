import { TableMenu } from "@/components/restaurant/guest/table-menu";

/** A table's QR code opens this page: menu, cart, order and call staff. */
export default async function DineTablePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <TableMenu token={token} />;
}
