import type { Metadata } from "next";
import { BroadcastingHero } from "@/components/features/whatsapp-broadcasting/BroadcastingHero";
import { WhyWhatsApp } from "@/components/features/whatsapp-broadcasting/WhyWhatsApp";
import { BroadcastingFeatures } from "@/components/features/whatsapp-broadcasting/BroadcastingFeatures";
import { ComplianceAndTiers } from "@/components/features/whatsapp-broadcasting/ComplianceAndTiers";
import { IndustriesSection } from "@/components/features/whatsapp-broadcasting/IndustriesSection";
import { FinalCTA } from "@/components/features/whatsapp-broadcasting/FinalCTA";
import { BroadcastingFAQ } from "@/components/features/whatsapp-broadcasting/BroadcastingFAQ";
import { FAQ_ITEMS } from "@/components/features/whatsapp-broadcasting/faq-data";

export const metadata: Metadata = {
  title: "WhatsApp Broadcast Software | Bulk WhatsApp Campaigns – ChatNexGen",
  description:
    "Send bulk WhatsApp broadcast campaigns officially via Meta Cloud API with ChatNexGen. Personalize approved templates, retarget unread leads, and track clicks from one platform.",
  alternates: { canonical: "/whatsapp-broadcast" },
  openGraph: {
    title: "WhatsApp Broadcast Software | Bulk WhatsApp Campaigns – ChatNexGen",
    description:
      "Send bulk WhatsApp broadcast campaigns officially via Meta Cloud API with ChatNexGen. Personalize approved templates, retarget unread leads, and track clicks from one platform.",
    url: "https://chatnexgen.online/whatsapp-broadcast",
    siteName: "ChatNexGen",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "WhatsApp Broadcast Software | Bulk WhatsApp Campaigns – ChatNexGen",
    description:
      "Send official bulk WhatsApp broadcasts, personalize templates, and track conversions with ChatNexGen.",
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
    <div className="overflow-x-clip">
      {/* FAQ JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1 — Hero */}
      <BroadcastingHero />

      {/* 2 — Why WhatsApp Marketing & Channel Benchmark */}
      <WhyWhatsApp />

      {/* 3 — Interactive Key Features Workbench (8 interactive sandboxes) */}
      <BroadcastingFeatures />

      {/* 4 — Safe Broadcasting & Messaging Tier Explorer */}
      <ComplianceAndTiers />

      {/* 5 — Interactive Industry Broadcast Templates */}
      <IndustriesSection />

      {/* 10 — Final CTA & Searchable/Filterable FAQ */}
      <FinalCTA />
      <BroadcastingFAQ />
    </div>
  );
}
