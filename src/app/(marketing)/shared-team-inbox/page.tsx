import { BroadcastingFAQ } from "@/components/features/whatsapp-broadcasting/BroadcastingFAQ";
import { FinalCTA } from "@/components/features/whatsapp-broadcasting/FinalCTA";
import { INBOX_FAQ_CATEGORIES, INBOX_FAQ_ITEMS } from "@/components/features/shared-inbox/faq-data";
import { InboxBeforeAfter, InboxFeatures, InboxHero, InboxSetup } from "@/components/features/shared-inbox/InboxSections";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: INBOX_FAQ_ITEMS.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
};

export default function SharedInboxPage() {
  return (
    <div className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <InboxHero />
      <InboxBeforeAfter />
      <InboxFeatures />
      <InboxSetup />
      <FinalCTA
        badge="Ready to share the load?"
        title="Give Your Whole Team One WhatsApp Inbox"
        text="Assign chats, share notes and let AI cover the quiet hours, all on the WhatsApp number your customers already use."
      />
      <BroadcastingFAQ
        items={INBOX_FAQ_ITEMS}
        categories={INBOX_FAQ_CATEGORIES}
        eyebrow="Answers for your team"
        title="Frequently Asked Questions"
        subtitle="How the shared inbox works for your team, your AI assistant and WhatsApp's rules."
        searchPlaceholder="Search questions (e.g. assign, notes, AI, 24 hours)..."
        searchLabel="Search shared inbox FAQs"
      />
    </div>
  );
}
