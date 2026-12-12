import { IntegrationsBeforeAfter, IntegrationsFeatures, IntegrationsHero, IntegrationsSetup } from "@/components/features/integrations/IntegrationSections";
import { INTEGRATIONS_FAQ_CATEGORIES, INTEGRATIONS_FAQ_ITEMS } from "@/components/features/integrations/faq-data";
import { BroadcastingFAQ } from "@/components/features/whatsapp-broadcasting/BroadcastingFAQ";
import { FinalCTA } from "@/components/features/whatsapp-broadcasting/FinalCTA";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: INTEGRATIONS_FAQ_ITEMS.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
};

export default function IntegrationsPage() {
  return (
    <div className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <IntegrationsHero />
      <IntegrationsBeforeAfter />
      <IntegrationsFeatures />
      <IntegrationsSetup />
      <FinalCTA badge="Ready to connect?" title="Put WhatsApp at the Centre of Your Business" text="Official WhatsApp API, ad leads, Google Sheets and webhooks, connected in minutes from your dashboard." />
      <BroadcastingFAQ items={INTEGRATIONS_FAQ_ITEMS} categories={INTEGRATIONS_FAQ_CATEGORIES} eyebrow="Answers about integrations" title="Frequently Asked Questions" subtitle="What ChatNexGen connects to today, and how to set it up." searchPlaceholder="Search questions (e.g. sheets, webhook, ads)..." searchLabel="Search integrations FAQs" />
    </div>
  );
}
