import type { Metadata } from "next";
import { QrCodesHero } from "@/components/features/qr-codes/qr-codes-hero";
import { QrCodesDemo } from "@/components/features/qr-codes/qr-codes-demo";
import { QrCodesSteps } from "@/components/features/qr-codes/qr-codes-steps";
import { QrCodesBenefits } from "@/components/features/qr-codes/qr-codes-benefits";
import { QrCodesFaq } from "@/components/features/qr-codes/qr-codes-faq";
import { QrCodesUseCases } from "@/components/features/qr-codes/qr-codes-use-cases";
import { QrCodesCta } from "@/components/features/qr-codes/qr-codes-cta";
import { FeatureLinks } from "@/components/features/clinic/clinic-sections";

export const metadata: Metadata = {
  title: "QR Codes and Standees — Booking, Google Reviews & Social | ChatNexGen",
  description:
    "Print one QR code standee for your counter. Customers scan to book a slot, leave a Google review, or find all your social pages. Download print-ready PNG and SVG.",
  alternates: { canonical: "/qr-codes" },
  openGraph: {
    title: "QR Codes and Standees — Booking, Google Reviews & Social | ChatNexGen",
    description:
      "Print one QR code standee for your counter. Customers scan to book a slot, leave a Google review, or find all your social pages.",
    url: "https://chatnexgen.online/qr-codes",
    siteName: "ChatNexGen",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QR Codes and Standees — Booking, Google Reviews & Social | ChatNexGen",
    description:
      "Print one QR code standee for your counter. Customers scan to book a slot, leave a Google review, or find all your social pages.",
  },
};

export default function QrCodesPage() {
  return (
    <div className="overflow-x-clip">
      <QrCodesHero />
      <QrCodesDemo />
      <QrCodesSteps />
      <QrCodesBenefits />
      <QrCodesUseCases />
      <QrCodesFaq />
      <FeatureLinks title="More features" exclude="/qr-codes" />
      <QrCodesCta />
    </div>
  );
}
