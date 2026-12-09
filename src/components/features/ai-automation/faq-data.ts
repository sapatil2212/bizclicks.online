export type FAQCategory =
  | "Getting Started"
  | "AI & Handoff"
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
  "AI & Handoff",
  "Pricing & API",
  "Automation",
] as const;

export const FAQ_ITEMS: FAQEntry[] = [
  {
    q: "What is the difference between an AI WhatsApp Chatbot and a regular WhatsApp chatbot?",
    a: "A regular WhatsApp chatbot follows scripted, keyword-triggered flows — it can only respond to predefined questions in a fixed order. ChatNexGen's AI WhatsApp Chatbot uses Natural Language Processing and machine learning to understand context, intent, and nuance. It learns from interactions, responds to open-ended questions, detects sentiment, and handles multi-turn conversations — far beyond what rule-based bots can do.",
    category: "Getting Started",
  },
  {
    q: "Is ChatNexGen's AI WhatsApp Chatbot built on the official WhatsApp Business API?",
    a: "Yes, 100%. ChatNexGen runs entirely on the official WhatsApp Business Platform (Cloud API) provided by Meta. This means zero risk of number bans, access to verified business profiles, full support for rich media messages (buttons, carousels, PDFs), and 0% markup on Meta's official conversation fees.",
    category: "Pricing & API",
  },
  {
    q: "Can I integrate the AI chatbot with my existing CRM, eCommerce platform, or other tools?",
    a: "Yes. ChatNexGen integrates with popular CRMs (HubSpot, Salesforce, Zoho), eCommerce platforms (Shopify, WooCommerce), and custom backends via webhooks and REST APIs. Every AI conversation can automatically sync lead data, update deal stages, trigger order actions, and push notes — without any manual data entry.",
    category: "Automation",
  },
  {
    q: "Can I hand over conversations from the AI chatbot to a human agent?",
    a: "Yes, seamlessly. When the AI's confidence score drops below the threshold, the topic requires human judgment, or the customer explicitly requests a human, ChatNexGen automatically escalates the conversation to your Shared Team Inbox. The full chat history and an AI-generated context summary transfer instantly — so your agent picks up without asking repeat questions.",
    category: "AI & Handoff",
  },
  {
    q: "How much does it cost to set up an AI WhatsApp Chatbot?",
    a: "ChatNexGen offers a free plan to get started. Paid plans begin based on the volume of conversations and features you need. Meta's WhatsApp Business Platform conversation fees apply at the official rates with 0% markup from ChatNexGen. There is no setup fee, no developer required, and you can go live in under 2 minutes.",
    category: "Pricing & API",
  },
  {
    q: "How do I train the AI WhatsApp Chatbot for my business?",
    a: "You train the AI by configuring your knowledge base (FAQs, product info, policies), setting a system prompt that defines the agent's persona and goals, and selecting a pre-built persona (Support Agent, Lead Qualifier, or Appointment Booker). ChatNexGen's AI Playground lets you preview and test responses before going live — no technical skills required.",
    category: "Getting Started",
  },
  {
    q: "Can the AI WhatsApp Chatbot send rich messages like buttons, lists, images, and documents?",
    a: "Yes. Because ChatNexGen runs on the official WhatsApp Business API, the AI can send interactive messages with Quick Reply buttons, List menus, Call-to-Action URLs, images, videos, PDFs, and product carousels. All rich media requires Meta-approved templates for the first outbound message, after which the conversation is fully interactive.",
    category: "Automation",
  },
  {
    q: "Does the AI chatbot support voice messages?",
    a: "Yes. ChatNexGen's AI can receive and transcribe WhatsApp voice notes (Voice-to-Text), reply with AI-generated voice messages (Text-to-Voice), and handle full Voice-to-Voice conversations. This is especially valuable for markets where voice is the preferred communication mode, such as rural India, the Middle East, and Latin America.",
    category: "AI & Handoff",
  },
];
