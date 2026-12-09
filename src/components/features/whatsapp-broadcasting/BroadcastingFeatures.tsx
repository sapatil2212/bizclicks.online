"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BulkCampaignMockup,
  ContactManagementMockup,
  MessageTemplateMockup,
  AudienceSegmentationMockup,
  PersonalizedMessageMockup,
  InteractiveMessageMockup,
  SchedulingMockup,
  AnalyticsMockup,
} from "./ui/FeatureMockups";

const FEATURES = [
  {
    title: "Bulk Campaigns",
    desc: "Send WhatsApp messages to your entire opted-in contact list at once. Manage campaigns, track delivery and monitor performance from one place.",
    mockup: BulkCampaignMockup,
  },
  {
    title: "Contact Management",
    desc: "Import, organize and manage your customer contacts. Keep your audience data clean and segmented for better targeting.",
    mockup: ContactManagementMockup,
  },
  {
    title: "Message Templates",
    desc: "Use Meta-approved WhatsApp message templates to reach your customers. Customize headers, body text and add dynamic variables.",
    mockup: MessageTemplateMockup,
  },
  {
    title: "Audience Segmentation",
    desc: "Segment your contact lists by tags, attributes and filters. Send the right message to the right audience.",
    mockup: AudienceSegmentationMockup,
  },
  {
    title: "Personalized Messages",
    desc: "Add dynamic variables to your messages to personalize every broadcast. Address customers by name and include relevant details.",
    mockup: PersonalizedMessageMockup,
  },
  {
    title: "Interactive Messages",
    desc: "Engage customers with WhatsApp interactive messages that include quick reply buttons and call-to-action links.",
    mockup: InteractiveMessageMockup,
  },
  {
    title: "Campaign Scheduling",
    desc: "Plan your campaigns in advance. Schedule broadcasts for the right time to reach your audience when they are most active.",
    mockup: SchedulingMockup,
  },
  {
    title: "Campaign Analytics",
    desc: "Track campaign performance with detailed delivery and engagement reporting. Monitor Sent, Delivered, Read and Failed metrics.",
    mockup: AnalyticsMockup,
  },
] as const;

export function BroadcastingFeatures() {
  const reduced = useReducedMotion();

  return (
    <section className="relative overflow-x-hidden bg-[var(--m-bg-secondary)]/30 border-y border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] mb-4">
            Everything You Need to Run Smarter WhatsApp Broadcast Campaigns
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            ChatNexGen brings campaign creation, contact management, personalization and performance tracking together in one streamlined platform.
          </p>
        </div>

        <div className="space-y-16 lg:space-y-24">
          {FEATURES.map((feature, i) => {
            const isEven = i % 2 === 0;
            const MockupComponent = feature.mockup;

            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: reduced ? 0 : 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5 }}
                className={`grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center ${isEven ? "" : "lg:flex lg:flex-row-reverse"}`}
              >
                <div className={`space-y-4 ${isEven ? "" : "lg:pl-8"}`}>
                  <span className="inline-block rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--m-text-heading)] leading-tight">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
                <div className={isEven ? "" : "lg:order-first"}>
                  <MockupComponent />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
