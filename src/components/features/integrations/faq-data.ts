/** /integrations questions. Only integrations that exist in the product are described. */
export const INTEGRATIONS_FAQ_CATEGORIES = ["All", "WhatsApp", "Google", "Developers"] as const;

export const INTEGRATIONS_FAQ_ITEMS = [
  { category: "WhatsApp", q: "Is ChatNexGen connected to the official WhatsApp API?", a: "Yes. Your number is connected to Meta's official WhatsApp Cloud API. Unofficial tools that copy WhatsApp Web can get numbers banned; this does not." },
  { category: "WhatsApp", q: "What do I need to connect my WhatsApp number?", a: "A Meta Business account with a WhatsApp Business number. You paste your Phone Number ID, WhatsApp Business Account ID and a permanent access token, and the setup guide shows where to find each one. On the Fully Managed plan, our team does it for you." },
  { category: "WhatsApp", q: "Do Facebook and Instagram ads work with it?", a: "Yes, with Click-to-WhatsApp ads. When someone taps the ad and messages you, they are saved as a contact, a deal is added to your pipeline and the AI knows which ad they came from." },
  { category: "Google", q: "What goes into Google Sheets?", a: "New WhatsApp leads and new bookings are added as rows as they happen. You can also send a test row, or send the last 30 days of leads and bookings in one go." },
  { category: "Google", q: "Do I need a developer for Google Sheets?", a: "No. Copy the ready-made Apps Script into your sheet, publish it as a web app and paste its link into ChatNexGen." },
  { category: "Google", q: "Can it help me get Google reviews?", a: "Yes. Add your Google review link and ChatNexGen creates a review page and QR codes. AI helps customers write their review, and they post it on Google." },
  { category: "Developers", q: "Do you support webhooks?", a: "Yes. Any automation can include a Send webhook step that posts JSON to your URL, with your own headers and body. If your server does not answer, the automation log shows the error." },
  { category: "Developers", q: "Do you integrate with Shopify, HubSpot or Zapier?", a: "There is no direct Shopify or HubSpot connector yet. Tools that accept webhooks, such as Zapier or Make, can receive data from your automations, and Google Sheets can feed many other apps." },
  { category: "Developers", q: "Can I import and export contacts?", a: "Yes. Import from CSV, Excel, PDF, Word or photos with AI, and export your contacts as a CSV file at any time." },
] as const;
