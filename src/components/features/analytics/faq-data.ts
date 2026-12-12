/** /analytics questions. Answers match the real dashboard and campaign reports. */
export const ANALYTICS_FAQ_CATEGORIES = ["All", "Dashboard", "Campaigns", "Other Reports"] as const;

export const ANALYTICS_FAQ_ITEMS = [
  { category: "Dashboard", q: "What does the dashboard show?", a: "New contacts, open and unread chats, messages received and sent, bookings, upcoming bookings, AI replies and your campaign delivery, read and reply rates." },
  { category: "Dashboard", q: "Which date ranges can I see?", a: "The last 7, 14, 30 or 90 days. Each number is compared with the same number of days just before." },
  { category: "Dashboard", q: "Do I need to install a tracking code?", a: "No. Reports are built from the messages, bookings, campaigns and deals already in your account." },
  { category: "Campaigns", q: "What can I see for each campaign?", a: "How many people it went to, and how many messages were delivered, read, replied to and failed, with a list of every recipient and their status." },
  { category: "Campaigns", q: "Why did some campaign messages fail?", a: "Each failed message shows the reason Meta gave, for example a number that is not on WhatsApp. Use it to clean your list or change your timing." },
  { category: "Campaigns", q: "Do replies to campaigns count?", a: "Yes. Replies are counted in the campaign report and arrive in your team inbox, where your team or the AI can answer." },
  { category: "Other Reports", q: "Can I see how my sales pipeline is doing?", a: "Yes. Each pipeline shows its total value, weighted value, average deal size, and the deals won and lost this month." },
  { category: "Other Reports", q: "Can I see which review QR code works best?", a: "Yes. Review analytics show scans, written reviews and Google opens for each QR code and review campaign." },
  { category: "Other Reports", q: "Can I check what an automation did?", a: "Yes. Every automation and chatbot flow run is logged step by step, including the reason when a run stopped." },
] as const;
