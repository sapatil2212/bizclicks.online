import { AnalyticsBeforeAfter, AnalyticsFeatures, AnalyticsHero, AnalyticsSetup } from "@/components/features/analytics/AnalyticsSections";
import { ANALYTICS_FAQ_CATEGORIES, ANALYTICS_FAQ_ITEMS } from "@/components/features/analytics/faq-data";
import { BroadcastingFAQ } from "@/components/features/whatsapp-broadcasting/BroadcastingFAQ";
import { FinalCTA } from "@/components/features/whatsapp-broadcasting/FinalCTA";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ANALYTICS_FAQ_ITEMS.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
};

export default function AnalyticsPage() {
  return (
    <div className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <AnalyticsHero />
      <AnalyticsBeforeAfter />
      <AnalyticsFeatures />
      <AnalyticsSetup />
      <FinalCTA badge="Ready to grow with data?" title="Know Exactly What Your WhatsApp Brings In" text="Campaigns, chats, bookings, deals and reviews, all measured for you from the day you connect your number." />
      <BroadcastingFAQ items={ANALYTICS_FAQ_ITEMS} categories={ANALYTICS_FAQ_CATEGORIES} eyebrow="Answers about analytics" title="Frequently Asked Questions" subtitle="What you can measure in ChatNexGen and where to find it." searchPlaceholder="Search questions (e.g. campaign, failed, pipeline)..." searchLabel="Search analytics FAQs" />
    </div>
  );
}
