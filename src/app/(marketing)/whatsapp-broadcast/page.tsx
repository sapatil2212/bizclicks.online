import type { Metadata } from "next";
import { BroadcastingHero } from "@/components/features/whatsapp-broadcasting/BroadcastingHero";
import { BroadcastingConversion } from "@/components/features/whatsapp-broadcasting/BroadcastingConversion";
import { WhyWhatsApp } from "@/components/features/whatsapp-broadcasting/WhyWhatsApp";
import { ProductBenefits } from "@/components/features/whatsapp-broadcasting/ProductBenefits";
import { PlatformFeatures } from "@/components/features/whatsapp-broadcasting/PlatformFeatures";
import { IndustriesSection } from "@/components/features/whatsapp-broadcasting/IndustriesSection";
import { FAQ_ITEMS } from "@/components/features/whatsapp-broadcasting/faq-data";
import { BelowFoldTop, BelowFoldBottom } from "./BelowFold";

export const metadata: Metadata = {
  title: "WhatsApp Broadcast Software | Bulk WhatsApp Campaigns – ChatNexGen",
  description:
    "Send WhatsApp broadcast campaigns with ChatNexGen. Manage customer contacts, personalize approved message templates and track campaign performance from one platform.",
  alternates: { canonical: "/whatsapp-broadcast" },
  openGraph: {
    title: "WhatsApp Broadcast Software | Bulk WhatsApp Campaigns – ChatNexGen",
    description:
      "Send WhatsApp broadcast campaigns with ChatNexGen. Manage customer contacts, personalize approved message templates and track campaign performance from one platform.",
    url: "https://chatnexgen.online/whatsapp-broadcast",
    siteName: "ChatNexGen",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "WhatsApp Broadcast Software | Bulk WhatsApp Campaigns – ChatNexGen",
    description: "Send WhatsApp broadcast campaigns with ChatNexGen.",
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

export default function WhatsAppBroadcastPage() {
  return (
    <div className="overflow-x-hidden">
      {/* FAQ JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1 — Hero (SSR, above fold) */}
      <BroadcastingHero />

      {/* 2 — Conversion (SSR, above fold) */}
      <BroadcastingConversion />

      {/* 3 — Why WhatsApp (SSR server component) */}
      <WhyWhatsApp />

      {/* 4 — BroadcastingFeatures + 5 — HowItWorks (client, ssr:false) */}
      <BelowFoldTop />

      {/* 6 — Product Benefits (SSR server component) */}
      <ProductBenefits />

      {/* 7 — Platform Features (SSR server component) */}
      <PlatformFeatures />

      {/* 8 — Industries (SSR server component) */}
      <IndustriesSection />

      {/* 9 — FinalCTA + 10 — BroadcastingFAQ (client, ssr:false) */}
      <BelowFoldBottom />
    </div>
  );
}
