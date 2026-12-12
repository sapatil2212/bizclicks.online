import { CrmBeforeAfter, CrmFeatures, CrmHero, CrmSetup } from "@/components/features/crm/CrmSections";
import { CRM_FAQ_CATEGORIES, CRM_FAQ_ITEMS } from "@/components/features/crm/faq-data";
import { BroadcastingFAQ } from "@/components/features/whatsapp-broadcasting/BroadcastingFAQ";
import { FinalCTA } from "@/components/features/whatsapp-broadcasting/FinalCTA";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: CRM_FAQ_ITEMS.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
};

export default function CRMPage() {
  return (
    <div className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <CrmHero />
      <CrmBeforeAfter />
      <CrmFeatures />
      <CrmSetup />
      <FinalCTA badge="Ready to close more deals?" title="Never Lose a WhatsApp Lead Again" text="Save every contact, track every deal and let follow-ups go out by themselves, right where your customers already talk to you." />
      <BroadcastingFAQ items={CRM_FAQ_ITEMS} categories={CRM_FAQ_CATEGORIES} eyebrow="Answers about the CRM" title="Frequently Asked Questions" subtitle="How contacts, pipelines and follow-ups work in ChatNexGen." searchPlaceholder="Search questions (e.g. import, pipeline, ads)..." searchLabel="Search CRM FAQs" />
    </div>
  );
}
