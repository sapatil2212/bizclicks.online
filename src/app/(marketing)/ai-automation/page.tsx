import type { Metadata } from "next";
import { AIAutomationHero } from "@/components/features/ai-automation/AIAutomationHero";
import { AIStats } from "@/components/features/ai-automation/AIStats";
import { AIFeatures } from "@/components/features/ai-automation/AIFeatures";
import { AIPlayground } from "@/components/features/ai-automation/AIPlayground";
import { AIUseCases } from "@/components/features/ai-automation/AIUseCases";
import { AIFinalCTA } from "@/components/features/ai-automation/AIFinalCTA";
import { AIAutomationFAQ } from "@/components/features/ai-automation/AIAutomationFAQ";
import { FAQ_ITEMS } from "@/components/features/ai-automation/faq-data";

export const metadata: Metadata = {
  title: "AI WhatsApp Chatbot — 24/7 Customer Support Automation | ChatNexGen",
  description:
    "Deploy an AI WhatsApp Chatbot on the official Meta Cloud API. Automate customer support, qualify leads, book appointments, and reply in 50+ languages — 24/7 without human intervention.",
  alternates: { canonical: "/ai-automation" },
  openGraph: {
    title: "AI WhatsApp Chatbot — 24/7 Customer Support Automation | ChatNexGen",
    description:
      "Deploy an AI WhatsApp Chatbot on the official Meta Cloud API. Automate customer support, qualify leads, book appointments, and reply in 50+ languages — 24/7 without human intervention.",
    url: "https://chatnexgen.online/ai-automation",
    siteName: "ChatNexGen",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI WhatsApp Chatbot — 24/7 Customer Support Automation | ChatNexGen",
    description:
      "Deploy an AI WhatsApp Chatbot on the official Meta Cloud API. Automate customer support, qualify leads, book appointments, and reply in 50+ languages — 24/7 without human intervention.",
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

export default function AIAutomationPage() {
  return (
    <div className="overflow-x-clip">
      {/* FAQ JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1 — Hero */}
      <AIAutomationHero />

      {/* 2 — AI Stats & Channel Benchmark */}
      <AIStats />

      {/* 3 — Interactive AI Feature Workbench (8 interactive sandboxes) */}
      <AIFeatures />

      {/* 4 — AI Agent Persona Playground */}
      <AIPlayground />

      {/* 5 — AI Use Cases by Industry */}
      <AIUseCases />

      {/* 6 — Final CTA */}
      <AIFinalCTA />

      {/* 7 — Searchable/Filterable FAQ */}
      <AIAutomationFAQ />
    </div>
  );
}
