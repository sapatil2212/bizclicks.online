import type { ReactNode } from "react";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "QR Codes and Standees — Booking, Google Reviews & Social Media",
  description:
    "Print one QR code standee for your counter. Customers scan to book a slot, leave a Google review, or find all your social pages. Download print-ready PNG and SVG.",
  path: "/qr-codes",
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
