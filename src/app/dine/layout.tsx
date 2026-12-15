import type { Metadata, Viewport } from "next";

/**
 * Guest pages reached from a restaurant table's QR code. Public, no sign-in.
 * Compact inputs use 15px+ text, and maximumScale stops iOS focus zoom.
 */
export const metadata: Metadata = {
  title: "Menu & order",
  robots: { index: false, follow: false },
  other: {
    "X-Frame-Options": "DENY",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#059669",
  colorScheme: "light",
};

export default function DineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
