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
    q: "What is a WhatsApp AI Chat Agent?",
    a: "A WhatsApp AI Chat Agent is an automated conversational AI that replies to customer messages on your WhatsApp Business number 24/7. It handles FAQs, qualifies leads, books appointments, and escalates to human agents when needed — all without any manual intervention.",
    category: "Getting Started",
  },
  {
    q: "How does the AI know what to say to customers?",
    a: "The AI is powered by a knowledge base you configure — including FAQs, product information, pricing, and policies. You also set a system prompt that defines the agent's persona, tone, and goals. ChatNexGen's playground lets you preview and refine these instructions before going live.",
    category: "Getting Started",
  },
  {
    q: "Can the AI qualify sales leads automatically?",
    a: "Yes. The AI collects intent signals, budget range, company size, and decision timeline through natural conversation. It scores each lead from 1–100, tags them as High, Medium, or Low value, and routes high-intent leads directly to your sales team with a conversation summary.",
    category: "Automation",
  },
  {
    q: "What happens when the AI can't answer a question?",
    a: "When the AI's confidence score drops below 70%, or the topic requires human judgment, it automatically escalates the conversation to a human agent in your Shared Team Inbox. The full chat history and AI-generated context summary transfer instantly so the agent picks up without asking repeat questions.",
    category: "AI & Handoff",
  },
  {
    q: "Does the AI work in multiple languages?",
    a: "Yes. The AI automatically detects the customer's language from their first message and replies in that same language. ChatNexGen's AI engine supports 50+ languages including Hindi, Arabic, Spanish, French, Portuguese, German, and more — with no additional configuration needed.",
    category: "Automation",
  },
  {
    q: "Will AI messages count against my Meta WhatsApp fees?",
    a: "Yes. Every AI-generated conversation counts as a standard Meta WhatsApp Business Platform conversation and is billed at the official Meta rate based on message category and recipient country. ChatNexGen charges 0% markup on these Meta fees — you pay exactly what Meta charges.",
    category: "Pricing & API",
  },
  {
    q: "How do I set up the AI agent on my WhatsApp number?",
    a: "Setup takes minutes. Connect your WhatsApp Business number via Meta Embedded Signup inside ChatNexGen, choose an AI persona (Support, Lead Qualifier, or Appointment Booker), configure your knowledge base and system prompt, and your AI agent goes live immediately on your existing number.",
    category: "Getting Started",
  },
  {
    q: "Can the AI book appointments through WhatsApp?",
    a: "Yes. The Appointment Booker persona collects the customer's name, preferred date and time, service type, and contact number conversationally inside the WhatsApp chat. It checks slot availability, confirms the booking, and sends a WhatsApp confirmation message with calendar details — no external forms needed.",
    category: "Automation",
  },
  {
    q: "How does human handoff work?",
    a: "When the AI detects low confidence, a sensitive topic, or a customer explicitly asking for a human, it pauses auto-replies and routes the conversation to your Shared Team Inbox with a full transcript and AI-generated summary. Any human agent can pick it up immediately and continue from where the AI left off.",
    category: "AI & Handoff",
  },
  {
    q: "Is the AI available 24/7 even on weekends and holidays?",
    a: "Yes. ChatNexGen's AI agents are hosted in the cloud and run continuously — 24 hours a day, 7 days a week, 365 days a year. There are no shift schedules, no sick days, and no overtime costs. Your customers always get an instant response regardless of the time or day.",
    category: "AI & Handoff",
  },
];
