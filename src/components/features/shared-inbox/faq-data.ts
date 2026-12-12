/** Shared Team Inbox questions. Answers match the real inbox; check it before changing one. */
export const INBOX_FAQ_CATEGORIES = ["All", "Getting Started", "Team & Access", "AI & Automation", "WhatsApp Rules"] as const;

export const INBOX_FAQ_ITEMS = [
  { category: "Getting Started", q: "Can my whole team use one WhatsApp number?", a: "Yes. Your business number is connected once through the official WhatsApp Business API, and every team member replies from their own login. Customers keep messaging the same number." },
  { category: "Getting Started", q: "Do team members need the business phone?", a: "No. The inbox opens in a web browser on a computer or phone, so nobody needs to hold the handset." },
  { category: "Getting Started", q: "Can we send photos, videos and documents?", a: "Yes. You can send and receive images, videos, voice notes and documents, reply to a specific message and react with emojis, just like in WhatsApp." },
  { category: "Team & Access", q: "How do we stop two people replying to the same customer?", a: "Assign the chat to one person. Everyone sees who owns it, \"Assigned to me\" shows each person their own chats, and \"Unassigned\" shows what is still waiting." },
  { category: "Team & Access", q: "What can each team member see?", a: "Agents get the inbox, conversations and contacts. Managers also get campaigns and pipelines. Admins have full access, including settings, team members and billing." },
  { category: "Team & Access", q: "Are internal notes sent to the customer?", a: "No. Notes are saved with the customer's details for your team only. The customer only ever sees your replies." },
  { category: "Team & Access", q: "Are there keyboard shortcuts?", a: "Yes. Press ? in the inbox to see them all, for example to resolve a chat, assign it to yourself, star it or pin it." },
  { category: "AI & Automation", q: "What does the AI do when my team is replying?", a: "When a team member has replied recently, the AI stays quiet in that chat. While a chat is marked Open, the AI only sends a short holding message." },
  { category: "AI & Automation", q: "Can I hand a chat back to the AI?", a: "Yes. Switch the chat to AI and it replies automatically again. Resolved chats are answered by the AI if the customer writes again." },
  { category: "AI & Automation", q: "What happens when a customer asks for a person?", a: "The AI tells the customer that someone will reply, marks the chat for your team and sends your team a notification." },
  { category: "WhatsApp Rules", q: "What is the 24-hour window?", a: "WhatsApp lets businesses send free-form replies for 24 hours after the customer's last message. The inbox shows the time left. After that, you can restart the chat with an approved template." },
  { category: "WhatsApp Rules", q: "Is this the official WhatsApp Business API?", a: "Yes. ChatNexGen uses Meta's official WhatsApp Cloud API, so your number is not at risk from unofficial tools." },
] as const;
