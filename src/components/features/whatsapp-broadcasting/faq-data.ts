export type FAQCategory =
  | "Getting Started"
  | "Limits & Safety"
  | "Pricing & API"
  | "Automation";

export interface FAQEntry {
  q: string;
  a: string;
  category: FAQCategory;
}

export const FAQ_CATEGORIES: readonly ("All" | FAQCategory)[] = [
  "All",
  "Getting Started",
  "Limits & Safety",
  "Pricing & API",
  "Automation",
] as const;

export const FAQ_ITEMS: FAQEntry[] = [
  {
    q: "What is WhatsApp Broadcasting?",
    a: "WhatsApp Broadcasting allows businesses to send messages to multiple opted-in customers via the official WhatsApp Business Platform. Each message arrives as a private 1:1 chat thread — never a group chat — so replies come straight into your shared team inbox.",
    category: "Getting Started",
  },
  {
    q: "Can I send bulk WhatsApp messages using ChatNexGen?",
    a: "Yes. ChatNexGen supports bulk WhatsApp broadcast campaigns through our official Meta Cloud API integration. You can send personalized, pre-approved templates to thousands of opted-in contacts, subject to your current Meta messaging tier and quality rating.",
    category: "Limits & Safety",
  },
  {
    q: "Do I need WhatsApp Business API access?",
    a: "Yes. Official WhatsApp Business Platform access is required for compliant API broadcasting. ChatNexGen guides you through Embedded Signup so you can connect your WhatsApp Business Account in minutes without technical overhead.",
    category: "Pricing & API",
  },
  {
    q: "Will my WhatsApp number get banned if I send broadcasts?",
    a: "No, as long as you follow WhatsApp Business policies. Because ChatNexGen runs strictly on the official Meta Cloud API, uses Meta-approved templates, enforces explicit opt-in, and honors instant STOP opt-outs, you avoid the ban risks of unofficial scraping or grey-area bulk tools.",
    category: "Limits & Safety",
  },
  {
    q: "How do WhatsApp messaging tiers and daily limits work?",
    a: "Meta assigns every phone number a daily unique-customer messaging tier starting at 250/day, then scaling automatically to 2,000, 10,000, 100,000, and Unlimited as your business verifies and maintains a Green Quality Rating.",
    category: "Limits & Safety",
  },
  {
    q: "Can I import contacts into ChatNexGen?",
    a: "Yes. You can import opted-in customer contacts via CSV/Excel upload, sync them through webhooks and CRM integrations, and organize everyone with custom attributes and tags for targeted segmentation.",
    category: "Getting Started",
  },
  {
    q: "Can I personalize WhatsApp broadcast messages?",
    a: "Yes. Meta-approved templates support dynamic variables such as {{first_name}}, {{order_id}}, or {{appointment_time}}, along with rich media headers, carousel cards, and interactive quick-reply or URL buttons.",
    category: "Getting Started",
  },
  {
    q: "Can I schedule WhatsApp campaigns in advance?",
    a: "Yes. You can schedule WhatsApp broadcasts up to 60 days in advance across your preferred timezone so offers, reminders, and event alerts go out when your audience is most active.",
    category: "Automation",
  },
  {
    q: "Can I track broadcast delivery, clicks, and retarget unread users?",
    a: "Yes. ChatNexGen tracks real-time Sent, Delivered, Read, Failed, Replied, and CTA Click metrics. With Smart Retargeting, you can launch a follow-up campaign in one click to contacts who didn't read or click your previous broadcast.",
    category: "Automation",
  },
  {
    q: "Can multiple team members manage WhatsApp replies?",
    a: "Yes. Every reply to a broadcast automatically routes into ChatNexGen's Shared Team Inbox, where multiple agents can collaborate, assign conversations, add internal notes, and update CRM pipeline stages.",
    category: "Automation",
  },
  {
    q: "Does ChatNexGen charge extra markup on Meta WhatsApp API fees?",
    a: "No. ChatNexGen charges 0% markup on official Meta WhatsApp conversation fees. Meta conversation charges depend on message category (Marketing, Utility, Authentication) and recipient country, billed transparently alongside your ChatNexGen plan.",
    category: "Pricing & API",
  },
  {
    q: "How fast can I get started with ChatNexGen?",
    a: "You can create your ChatNexGen workspace, connect your WhatsApp Business number via Meta Embedded Signup, import contacts, and send your first broadcast campaign in under 30 minutes.",
    category: "Getting Started",
  },
];
