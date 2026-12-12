/** /crm questions. Answers match the real Contacts and Pipelines pages. */
export const CRM_FAQ_CATEGORIES = ["All", "Contacts", "Pipelines", "Automation"] as const;

export const CRM_FAQ_ITEMS = [
  { category: "Contacts", q: "Are WhatsApp contacts saved automatically?", a: "Yes. Anyone who messages your WhatsApp number is saved as a contact with their name and number, and every chat stays linked to them." },
  { category: "Contacts", q: "Can I import my existing customer list?", a: "Yes. Upload a CSV, Excel, PDF or Word file, or a photo of a business card or register. AI finds the names and numbers, skips duplicates, and you check the list before it is saved." },
  { category: "Contacts", q: "Can I export my contacts?", a: "Yes. Download your contacts as a CSV file at any time." },
  { category: "Contacts", q: "Can I store extra details about a contact?", a: "Yes. Add tags, notes and custom fields to any contact. Your team sees them next to the chat." },
  { category: "Pipelines", q: "Can I create my own pipeline stages?", a: "Yes. Start from a ready-made pipeline, such as property sales, admissions, online orders, patient journey or agency work, or describe your business and let AI suggest the stages. You can rename and reorder them any time." },
  { category: "Pipelines", q: "What is weighted pipeline value?", a: "Each open deal is counted by how far along it is: early stages count less and later stages count more. It gives you a realistic idea of what is likely to close. Lost deals are left out." },
  { category: "Pipelines", q: "Can I have more than one pipeline?", a: "Yes. Create a separate pipeline for each kind of sale, for example new admissions and renewals." },
  { category: "Automation", q: "Do leads from Facebook and Instagram ads go into the CRM?", a: "Yes. When someone messages you from a Click-to-WhatsApp ad, they are saved as a contact and a deal is added to your pipeline, with the ad noted on it." },
  { category: "Automation", q: "How do automatic follow-ups work?", a: "When a customer stops replying, up to three friendly follow-ups go out within 24 hours, only in the daytime. They stop as soon as the customer replies, books or asks you to stop. You can switch them off." },
  { category: "Automation", q: "Can automations add tags or create deals?", a: "Yes. Automations can add or remove tags, update contact fields and create deals when a message matches your rules." },
] as const;
