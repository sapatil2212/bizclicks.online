import type { IndustrySlug } from "./industry-nav";

/** Product features an industry page can point at; names, icons and links are in industry-features.ts. */
export type FeatureKey =
  | "ai" | "booking" | "broadcast" | "inbox" | "crm" | "reviews" | "flows" | "followup" | "members" | "sheets"
  | "receptionist" | "clinicBooking" | "reminders" | "queue" | "consultation" | "prescriptions" | "records" | "staff"
  | "qrOrdering" | "kitchen" | "tableService" | "restaurantPayments" | "orderUpdates" | "guestFeedback" | "restaurantSales";

/** "c" is the customer, "b" is the business, "n" is a system line. */
export type ChatLine = ["c" | "b" | "n", string];

export type Visual =
  | { kind: "chat"; lines: ChatLine[] }
  | { kind: "list"; title: string; rows: { name: string; detail: string; tag: string; tone?: "good" | "warn" }[] };

export interface IndustryProblem {
  /** The problem in a few words, as the owner would say it. */
  name: string;
  today: string;
  solution: string;
  feature: FeatureKey;
  visual: Visual;
}

export interface IndustryContent {
  metaTitle: string;
  metaDescription: string;
  title: string;
  accent: string;
  subtitle: string;
  /** Sample business shown in the demo. */
  business: string;
  /** What this industry calls its customers. */
  customers: string;
  problems: IndustryProblem[];
  features: { key: FeatureKey; text: string }[];
  faqs: { q: string; a: string }[];
}

/** How a happy customer leaves a Google review; the same for every business. */
const reviewSteps = (where: string): Visual => ({
  kind: "list",
  title: "What your customer does",
  rows: [
    { name: "Scans your QR code", detail: where, tag: "Step 1" },
    { name: "Rates the experience", detail: "One tap, no app to install", tag: "Step 2" },
    { name: "Gets help with the words", detail: "AI turns their answers into a review", tag: "Step 3" },
    { name: "Posts it on Google", detail: "On your own business page", tag: "Done", tone: "good" },
  ],
});

/**
 * Page copy. Claims match what the product does today, so check the feature
 * before changing one. Automatic appointment reminders, the live queue and
 * patient records are clinic-only; members and packages are fitness-only;
 * other businesses take one booking per time slot.
 */
export const INDUSTRY_CONTENT: Record<IndustrySlug, IndustryContent> = {
  healthcare: {
    metaTitle: "WhatsApp Software for Clinics and Hospitals",
    metaDescription: "Fewer calls, fewer missed visits and a calm waiting room. Booking, live queue, reminders, prescriptions and patient records for clinics, all on WhatsApp.",
    title: "Run your whole clinic",
    accent: "from WhatsApp",
    subtitle: "Bookings, queue, prescriptions and patient records work together, so your staff spend less time on the phone.",
    business: "Sunrise Clinic",
    customers: "patients",
    problems: [
      {
        name: "The phone never stops ringing",
        today: "Reception spends the day answering the same questions about timings and fees. Calls after closing time are simply lost.",
        solution: "The AI receptionist replies on WhatsApp in the patient's language, shows real free times and books the visit, even at midnight.",
        feature: "receptionist",
        visual: { kind: "chat", lines: [["c", "Is Dr. Mehta available tomorrow evening?"], ["b", "Yes. Dr. Mehta is free tomorrow at 5:00, 5:30 and 6:30 PM. Which time suits you, and what is the patient's name?"], ["c", "5:30, Ramesh Kale"], ["b", "✅ Booked! Ramesh Kale with Dr. Mehta, tomorrow at 5:30 PM. Your queue number is 7."]] },
      },
      {
        name: "Patients forget their visit",
        today: "A missed visit leaves the doctor waiting, and that time slot cannot be sold again.",
        solution: "Reminders go out one day, two hours and one hour before. If a patient still misses the visit, they get your booking link to choose a new time.",
        feature: "reminders",
        visual: { kind: "chat", lines: [["n", "1 day before"], ["b", "Hi Ramesh, your visit with Dr. Mehta is tomorrow at 5:30 PM. See you then!"], ["n", "2 hours before"], ["b", "Hi Ramesh, your visit is today at 5:30 PM."], ["n", "If the visit is missed"], ["b", "We missed you today, Ramesh. Tap here to choose a new time."]] },
      },
      {
        name: "The waiting room is crowded",
        today: "Everyone arrives early, stands at the desk and asks when their turn will come.",
        solution: "Each patient gets a token and a private link that shows how many people are ahead, so they can wait at home. A TV screen shows the current number.",
        feature: "queue",
        visual: { kind: "list", title: "Dr. Mehta's queue", rows: [{ name: "Token 5", detail: "In the doctor's room", tag: "Now", tone: "good" }, { name: "Token 6", detail: "Please come in soon", tag: "Next" }, { name: "Token 7", detail: "Sees 1 person ahead on their phone", tag: "Waiting" }, { name: "Token 4", detail: "Came late, back in the queue", tag: "Late", tone: "warn" }] },
      },
      {
        name: "Old records are hard to find",
        today: "Past prescriptions sit in paper files, so the doctor starts from zero and allergies can be missed.",
        solution: "Every visit, allergy and prescription stays on one patient page. The new prescription goes to the patient as a PDF on WhatsApp.",
        feature: "records",
        visual: { kind: "list", title: "Ramesh Kale, 52", rows: [{ name: "Allergy", detail: "Penicillin", tag: "Alert", tone: "warn" }, { name: "Today", detail: "Blood pressure check", tag: "Sent on WhatsApp", tone: "good" }, { name: "12 August", detail: "Fever, 3 day course", tag: "Prescription" }, { name: "3 May", detail: "First visit", tag: "Prescription" }] },
      },
    ],
    features: [
      { key: "clinicBooking", text: "Patients book a doctor from your link, QR code or WhatsApp." },
      { key: "receptionist", text: "Answers and books patients day or night, in their language." },
      { key: "queue", text: "Tokens, a waiting-room screen and a tracking link for patients." },
      { key: "reminders", text: "Reminders before the visit, thank-yous and follow-ups after it." },
      { key: "consultation", text: "Doctors speak, review and sign the prescription." },
      { key: "prescriptions", text: "Your letterhead as a PDF on WhatsApp, with a QR that proves it is genuine." },
      { key: "records", text: "History, allergies and past visits on one page." },
      { key: "staff", text: "Separate logins for doctors and reception, with leave handling." },
      { key: "reviews", text: "Ask for a Google review while the visit is still fresh." },
    ],
    faqs: [
      { q: "Does it work for a hospital with several departments?", a: "Yes. Patients pick a department first and see only its doctors. Each doctor has their own timings, queue and login." },
      { q: "Can reception staff see medical details?", a: "You decide what each staff login can open. Reception can run bookings and the queue without seeing consultation notes." },
    ],
  },

  "gyms-and-fitness": {
    metaTitle: "Gym Management Software with WhatsApp",
    metaDescription: "Manage gym members and packages, see who is about to expire, answer fee enquiries with AI and bring old members back with WhatsApp campaigns.",
    title: "Keep members coming back",
    accent: "to your gym",
    subtitle: "See who is due for renewal, answer every fee enquiry and win back old members, all from WhatsApp.",
    business: "Pulse Fitness",
    customers: "members",
    problems: [
      {
        name: "Memberships lapse quietly",
        today: "Renewal dates sit in a register. You find out only after the member has stopped coming.",
        solution: "Your members page shows who expires in the next 7 days and who has already expired, so you can message them on WhatsApp in time.",
        feature: "members",
        visual: { kind: "list", title: "Memberships to renew", rows: [{ name: "Neha Joshi", detail: "Quarterly plan", tag: "2 days left", tone: "warn" }, { name: "Arjun Rao", detail: "Monthly plan", tag: "5 days left", tone: "warn" }, { name: "Kiran Shah", detail: "Yearly plan", tag: "Expired" }, { name: "Sana Khan", detail: "Quarterly plan", tag: "Renewed", tone: "good" }] },
      },
      {
        name: "Fee enquiries go cold",
        today: "People ask for fees in the evening rush. By the time someone replies, they have joined the gym next door.",
        solution: "AI answers fees and timings right away and books a trial. If the person goes quiet, it checks in again by itself.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "What are the monthly charges?"], ["b", "Hi! Our monthly plan is ₹1,500 and quarterly is ₹3,900, which saves you ₹600. Would you like a free trial tomorrow?"], ["n", "3 hours later, no reply"], ["b", "Hi again! Shall I keep a trial slot for you tomorrow morning or evening?"], ["c", "Evening, 7 pm"], ["b", "Perfect. May I have your name, please?"]] },
      },
      {
        name: "Joining means paperwork",
        today: "Every new member is written in a book, then typed into Excel, then told the dates by hand.",
        solution: "Add the member once with a package. They get a member ID and a welcome message with their plan dates. You can import your existing list too.",
        feature: "members",
        visual: { kind: "chat", lines: [["n", "Neha is added with a quarterly package"], ["b", "Welcome to Pulse Fitness, Neha! 💪\nMember ID: PF-0042\nPlan: Quarterly\nValid until: 28 February"], ["c", "Thank you! What time do you open on Sunday?"], ["b", "We are open from 7 AM to 12 noon on Sundays. See you!"]] },
      },
      {
        name: "Old members never return",
        today: "You have hundreds of past members in your phone and no easy way to reach them.",
        solution: "Tag them once and send a comeback offer to everyone in minutes. Replies land in your inbox, and AI answers questions about the offer.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Kiran, we miss you at Pulse Fitness! Rejoin this week and pay no joining fee."], ["c", "Is it for the yearly plan also?"], ["b", "Yes, it covers monthly, quarterly and yearly plans until Sunday. Shall I ask the team to keep it ready for you?"], ["c", "Yes please"]] },
      },
    ],
    features: [
      { key: "members", text: "Member IDs, packages, payments and expiry dates in one place." },
      { key: "ai", text: "Answers fees, timings and class questions at any hour." },
      { key: "booking", text: "People book a trial or session from a link or QR code." },
      { key: "broadcast", text: "Renewal offers and new batch news to the right members." },
      { key: "followup", text: "Friendly nudges when an enquiry goes quiet." },
      { key: "reviews", text: "A QR at the desk that turns happy members into reviews." },
    ],
    faqs: [
      { q: "Can I import my current member list?", a: "Yes. Upload your list and AI reads the names, numbers and plans for you to check before saving." },
      { q: "Does it suit a yoga or dance studio?", a: "Yes. Create packages with any number of days and any price, such as a 10 day workshop or a yearly plan." },
    ],
  },

  "salons-and-spas": {
    metaTitle: "Salon and Spa Booking Software with WhatsApp",
    metaDescription: "Take salon bookings on WhatsApp while you work, fill slow days with offers, win back old customers and collect more Google reviews.",
    title: "Full chairs, fewer calls",
    accent: "for your salon",
    subtitle: "Customers book on WhatsApp while your hands are busy, and slow days fill up with one message.",
    business: "Glow Salon",
    customers: "customers",
    problems: [
      {
        name: "You can't pick up mid-haircut",
        today: "The phone rings while you are with a customer. You miss it, and they call another salon.",
        solution: "AI replies on WhatsApp in seconds, shares your prices and books a free time. You just see the new booking.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "Hi, haircut aur hair spa ka kitna hoga?"], ["b", "Haircut ₹400 aur hair spa ₹900 hai, total ₹1,300. Aap kab aana chahenge?"], ["c", "Saturday 5 baje, Pooja"], ["b", "✅ Booking confirmed\n👤 Pooja\n📅 Saturday, 5:00 PM\n🎟️ Queue No: 4"]] },
      },
      {
        name: "Weekdays are empty",
        today: "Weekends are packed, but the chairs sit idle from Monday to Thursday.",
        solution: "Send a weekday offer to customers you choose. Each message carries the customer's own name, and you see who read it.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Pooja! This week only: 20% off hair spa, Monday to Thursday. Reply YES to book."], ["c", "YES"], ["b", "Lovely! Which day suits you, and would you like morning or evening?"], ["c", "Wednesday evening"]] },
      },
      {
        name: "Happy customers don't review",
        today: "Customers love the result and promise a review, then forget by the time they reach home.",
        solution: "A QR code at the counter opens your review page. AI helps with the words, and the customer posts it on Google.",
        feature: "reviews",
        visual: reviewSteps("On the mirror or at the counter"),
      },
      {
        name: "Enquiries fade away",
        today: "Someone asks for a bridal price, you reply, and the chat ends there.",
        solution: "Save every enquiry as a lead with a stage. If they go quiet, a polite follow-up goes out by itself.",
        feature: "crm",
        visual: { kind: "list", title: "Bridal enquiries", rows: [{ name: "Ayesha S.", detail: "Bridal package, February", tag: "Price sent" }, { name: "Ritu M.", detail: "Engagement makeup", tag: "Follow up today", tone: "warn" }, { name: "Komal P.", detail: "Bridal and family", tag: "Booked", tone: "good" }, { name: "Divya K.", detail: "Pre-bridal skin care", tag: "New" }] },
      },
    ],
    features: [
      { key: "ai", text: "Shares prices and books customers in their own language." },
      { key: "booking", text: "One link and QR for your Instagram bio, mirror and bill." },
      { key: "broadcast", text: "Festival offers and weekday deals, sent by name." },
      { key: "reviews", text: "A counter QR that makes reviewing on Google easy." },
      { key: "crm", text: "Track bridal and party enquiries until they book." },
      { key: "inbox", text: "Your whole front desk on one WhatsApp number." },
    ],
    faqs: [
      { q: "Can customers see only my free times?", a: "Yes. The booking page follows your working hours and closed days, and hides times that are already taken." },
      { q: "Will AI reply in Hindi or Marathi?", a: "Yes. It answers in the language the customer writes in, including mixed Hindi and English." },
    ],
  },

  education: {
    metaTitle: "WhatsApp CRM for Schools, Coaching and Institutes",
    metaDescription: "Answer admission enquiries in seconds, track each student from enquiry to enrolment and send notices to parents on WhatsApp.",
    title: "Turn enquiries into",
    accent: "enrolled students",
    subtitle: "Answer every course question right away, follow each admission to the end and keep parents informed.",
    business: "Bright Academy",
    customers: "students and parents",
    problems: [
      {
        name: "Admission season floods your phone",
        today: "Hundreds of parents ask about fees, batches and dates at once. Many wait a day and choose another institute.",
        solution: "AI answers from your own course details within seconds, at any hour, and passes serious enquiries to a counsellor.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "What are the fees for class 10 maths?"], ["b", "Class 10 maths is ₹18,000 for the year, and you can pay in 3 parts. Batches run at 4 PM and 6 PM. Would you like a free demo class?"], ["c", "Yes, but I want to speak to a teacher first"], ["n", "Passed to your counsellor"], ["b", "Of course! I have told our counsellor, who will reply to you here shortly."]] },
      },
      {
        name: "Counsellors lose track",
        today: "Enquiries live in diaries and personal phones, so nobody knows who still needs a call.",
        solution: "Every student sits on an admissions board, from enquiry to enrolled. You see the stage and who is handling it.",
        feature: "crm",
        visual: { kind: "list", title: "Admissions", rows: [{ name: "Aarav Deshmukh", detail: "Class 10 maths", tag: "Enquiry" }, { name: "Isha Nair", detail: "NEET batch", tag: "Counselling" }, { name: "Rohan Gupta", detail: "Class 12 physics", tag: "Fee pending", tone: "warn" }, { name: "Meera Pillai", detail: "NEET batch", tag: "Enrolled", tone: "good" }] },
      },
      {
        name: "Parents miss notices",
        today: "Holiday, exam and fee notices get buried in busy groups that parents have muted.",
        solution: "Send a notice straight to each parent of a batch, with the student's name in it, and see who has read it.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Dear parent, Aarav's unit test is on Friday at 4 PM. Please ask him to carry his ID card."], ["c", "Which chapters are included?"], ["b", "Chapters 4 to 6: quadratic equations, progressions and triangles."]] },
      },
      {
        name: "Enquiries without details",
        today: "A message says only \"course details please\", and your team spends ten messages finding out which course.",
        solution: "A chat flow asks for the student's name and course step by step, then hands a complete enquiry to your team.",
        feature: "flows",
        visual: { kind: "chat", lines: [["c", "admission"], ["b", "Welcome to Bright Academy! What is the student's name?"], ["c", "Isha Nair"], ["b", "Thanks, Isha. Which course are you interested in?"], ["c", "NEET"], ["n", "Complete enquiry sent to your team"]] },
      },
    ],
    features: [
      { key: "ai", text: "Answers fees, batches and eligibility from your own details." },
      { key: "crm", text: "A ready-made admissions board, from enquiry to enrolled." },
      { key: "broadcast", text: "Notices and fee reminders to one batch or everyone." },
      { key: "flows", text: "Collects the student's name and course in chat." },
      { key: "booking", text: "Parents book a counselling or demo slot themselves." },
      { key: "inbox", text: "All counsellors on one number, with chats assigned." },
    ],
    faqs: [
      { q: "Can I message only one batch?", a: "Yes. Tag students by batch or class, then send to that tag alone." },
      { q: "Can AI say something wrong about fees?", a: "AI answers from the courses, prices and FAQs you enter. If a detail is missing, it is told to say it will check with your team." },
    ],
  },

  "real-estate": {
    metaTitle: "WhatsApp CRM for Real Estate Leads and Site Visits",
    metaDescription: "Reply to property leads in seconds, capture budget and location, book site visits and track each buyer until booking on WhatsApp.",
    title: "Reply first and",
    accent: "book more site visits",
    subtitle: "Every property lead gets an answer in seconds, and you always know where each buyer stands.",
    business: "Skyline Homes",
    customers: "buyers",
    problems: [
      {
        name: "Ad leads wait too long",
        today: "You pay for every ad lead, but they arrive at night or during a site visit. By morning they have spoken to three brokers.",
        solution: "AI replies the moment a lead messages. When they tap your Click-to-WhatsApp ad, it knows which ad brought them.",
        feature: "ai",
        visual: { kind: "chat", lines: [["n", "Came from your ad: 2 BHK in Baner"], ["c", "Hi, I want more details"], ["b", "Hi! You're asking about our 2 BHK homes in Baner. They start at ₹78 lakh, with possession next December. Is it for your own use or investment?"], ["c", "Own use. Can I see it on Sunday?"], ["b", "Sure! What time suits you on Sunday, and may I have your name?"]] },
      },
      {
        name: "Casual enquiries eat your time",
        today: "Your team calls every lead, and most turn out to have a different budget or area in mind.",
        solution: "A chat flow asks for area, budget and size first, so your team calls the buyers who match.",
        feature: "flows",
        visual: { kind: "chat", lines: [["c", "Property"], ["b", "Happy to help! Which area are you looking in?"], ["c", "Baner or Aundh"], ["b", "And your budget?"], ["c", "Up to 85 lakh"], ["n", "Lead sent to your team: Baner or Aundh, ₹85 lakh"]] },
      },
      {
        name: "Nobody knows where a deal stands",
        today: "Buyers take months to decide. Details stay in one agent's phone and leave with that agent.",
        solution: "A ready-made property pipeline shows every buyer's stage, from enquiry to site visit to booking.",
        feature: "crm",
        visual: { kind: "list", title: "Your pipeline", rows: [{ name: "Vikram S.", detail: "2 BHK, Baner", tag: "Site visit fixed" }, { name: "Anita and Raj", detail: "3 BHK, Aundh", tag: "Negotiation", tone: "warn" }, { name: "Farhan Q.", detail: "2 BHK, Baner", tag: "Booking done", tone: "good" }, { name: "Leena T.", detail: "Plot, Wakad", tag: "Enquiry" }] },
      },
      {
        name: "Old leads are forgotten",
        today: "A new project launches, and last year's interested buyers never hear about it.",
        solution: "Tag buyers by area and budget, then announce the launch only to those it suits, with the brochure attached.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Vikram, our new tower in Baner opens for booking on Saturday. 2 BHK homes from ₹74 lakh. Want the floor plan?"], ["c", "Yes, send it"], ["n", "Vikram moves to the top of your inbox"]] },
      },
    ],
    features: [
      { key: "ai", text: "Answers price, location and possession questions instantly." },
      { key: "crm", text: "A property pipeline, from enquiry to booking done." },
      { key: "flows", text: "Collects budget, area and size before your team calls." },
      { key: "broadcast", text: "Launches and price updates to buyers who match." },
      { key: "inbox", text: "Leads shared between agents, with none answered twice." },
      { key: "followup", text: "Polite nudges when a buyer goes quiet." },
    ],
    faqs: [
      { q: "Does it work with Facebook and Instagram ads?", a: "Yes, with Click-to-WhatsApp ads. The chat opens on your number, and AI sees which ad the buyer came from." },
      { q: "What if an agent leaves?", a: "The chats, notes and pipeline stay in your account. Assign the leads to someone else and carry on." },
    ],
  },

  "retail-and-ecommerce": {
    metaTitle: "WhatsApp Marketing for Retail Shops and Online Stores",
    metaDescription: "Send offers customers actually see, answer product questions with AI and let your whole team sell from one WhatsApp number.",
    title: "Sell more on the app",
    accent: "customers already use",
    subtitle: "Send offers people see, answer product questions in seconds and keep every order in view.",
    business: "Urban Thread",
    customers: "customers",
    problems: [
      {
        name: "Your offers go unseen",
        today: "SMS is ignored, email goes to spam and social posts reach a fraction of your followers.",
        solution: "Send the offer on WhatsApp with a photo and a button, to the customers you choose. See who got it, read it and replied.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Ananya! Our festive kurta collection is here. 15% off for you until Sunday."], ["c", "Do you have this in size M?"], ["b", "Yes, M is available in maroon and teal. Shall I keep one aside for you?"], ["c", "Maroon please"]] },
      },
      {
        name: "The same questions all day",
        today: "Price? Size? Timings? Do you deliver? Your staff type the same answers fifty times a day.",
        solution: "Teach AI once. It answers from your product list and FAQs, and calls your team only when a customer asks for a person.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "Do you deliver to Nashik? 🎤 Voice note"], ["b", "Yes, we deliver to Nashik in 3 to 4 days. Delivery is free above ₹999."], ["c", "And return policy?"], ["b", "You can exchange within 7 days if the tags are on. Anything else I can help with?"]] },
      },
      {
        name: "Orders get lost in chats",
        today: "Orders, payments and addresses are mixed into hundreds of chats, and some are simply missed.",
        solution: "Turn a chat into an order card and move it along: payment pending, paid, shipped, delivered.",
        feature: "crm",
        visual: { kind: "list", title: "Orders", rows: [{ name: "Ananya R.", detail: "Maroon kurta, M", tag: "Payment pending", tone: "warn" }, { name: "Suresh P.", detail: "2 shirts", tag: "Paid" }, { name: "Nikita J.", detail: "Silk dupatta", tag: "Shipped" }, { name: "Faiz A.", detail: "Wedding sherwani", tag: "Delivered", tone: "good" }] },
      },
      {
        name: "One phone, many staff",
        today: "The shop's WhatsApp is on one phone. When that person is busy, customers wait.",
        solution: "Your whole team replies from one number on their own screens. Assign chats, add notes and use saved replies.",
        feature: "inbox",
        visual: { kind: "list", title: "Shared inbox", rows: [{ name: "Ananya R.", detail: "Do you have this in size M?", tag: "Priya", tone: "good" }, { name: "Suresh P.", detail: "Where is my order?", tag: "Amit", tone: "good" }, { name: "New customer", detail: "Wholesale price?", tag: "Unassigned", tone: "warn" }] },
      },
    ],
    features: [
      { key: "broadcast", text: "New arrivals and sale offers with photos and buttons." },
      { key: "ai", text: "Answers price, size and delivery questions all day." },
      { key: "crm", text: "Track orders from payment pending to delivered." },
      { key: "inbox", text: "Your team on one number, with saved replies." },
      { key: "reviews", text: "A bill-counter QR for Google reviews and social pages." },
      { key: "followup", text: "A nudge for customers who asked but did not buy." },
    ],
    faqs: [
      { q: "Is sending offers on WhatsApp allowed?", a: "Yes, to customers who agreed to hear from you. Messages go through the official WhatsApp Business API with approved templates, and people can opt out." },
      { q: "Can I upload my customer list?", a: "Yes. Import contacts from a CSV file and tag them, for example by city or what they bought." },
    ],
  },

  "hotels-and-restaurants": {
    metaTitle: "WhatsApp Software for Hotels and Restaurants",
    metaDescription: "QR table ordering, a live kitchen display, UPI bills and WhatsApp order updates for restaurants, plus AI replies, room enquiries and Google reviews for hotels.",
    title: "Answer every guest,",
    accent: "day and night",
    subtitle: "Guests scan the table QR to order and pay, the kitchen sees every order live, and WhatsApp keeps everyone updated. Room enquiries and offers too.",
    business: "Coral Bay",
    customers: "guests",
    problems: [
      {
        name: "Late-night room enquiries",
        today: "Guests plan trips at night. With no reply, they book on a travel site and you pay its commission.",
        solution: "A room reservation flow asks for dates, guests and room type straight away, so your front desk only has to confirm.",
        feature: "flows",
        visual: { kind: "chat", lines: [["c", "Room available?"], ["b", "Welcome to Coral Bay! What are your check-in and check-out dates?"], ["c", "20 to 22 December"], ["b", "How many guests, and which room type would you like?"], ["c", "2 adults, sea view"], ["n", "Complete request sent to your front desk"]] },
      },
      {
        name: "Waiters can't keep up at rush hour",
        today: "Guests wait to get a menu, wait to order, then wait again for the bill. Tables turn slowly on your busiest nights.",
        solution: "Every table gets its own QR code. Guests scan, browse the menu with photos and veg marks, and order from their phone. The order lands on your screen with the table number.",
        feature: "qrOrdering",
        visual: { kind: "list", title: "Orders from table QR codes", rows: [{ name: "#1042, Table 4", detail: "2 Paneer Tikka, 1 Masala Dosa", tag: "New", tone: "warn" }, { name: "#1041, Table 9", detail: "1 Veg Biryani, 2 Sweet Lassi", tag: "Preparing" }, { name: "#1040, Table 2", detail: "3 Butter Naan, 1 Dal Makhani", tag: "Ready", tone: "good" }, { name: "#1039, Takeaway", detail: "2 Cold Coffee", tag: "Served", tone: "good" }] },
      },
      {
        name: "Orders get lost on the way to the kitchen",
        today: "Paper slips go missing, the kitchen cooks in the wrong order, and guests keep asking where their food is.",
        solution: "The kitchen display shows every order with its age and notes. One tap moves it from accepted to preparing to ready, and the guest gets a WhatsApp update each time.",
        feature: "kitchen",
        visual: { kind: "chat", lines: [["n", "Order #1042 placed from Table 4"], ["b", "Hi Meera, we have received your order #1042 at Coral Bay (Table 4). Total: ₹735. Track it here: coralbay.in/t/1042"], ["b", "Your order #1042 at Coral Bay has been accepted and is being prepared."], ["b", "Good news Meera! Your order #1042 is ready."]] },
      },
      {
        name: "Settling the bill takes too long",
        today: "Guests wave for the bill, wait for the card machine, and staff add up tax and service charge by hand.",
        solution: "The bill adds GST and service charge for you. Guests pay the balance with a UPI link from their phone, and staff record cash, card or split payments in a tap.",
        feature: "restaurantPayments",
        visual: { kind: "list", title: "Today's payments", rows: [{ name: "#1038, Table 6", detail: "₹1,240 by UPI", tag: "Paid", tone: "good" }, { name: "#1037, Table 1", detail: "₹600 cash of ₹980", tag: "Partly paid", tone: "warn" }, { name: "#1036, Table 3", detail: "₹455 by card", tag: "Paid", tone: "good" }, { name: "#1035, Table 8", detail: "₹1,560", tag: "Unpaid" }] },
      },
      {
        name: "Guests ask the same things",
        today: "Check-in time, parking, Jain food, pets. Your staff repeat the answers all day, in several languages.",
        solution: "AI answers from your own details in the guest's language, and brings in your staff when the guest asks.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "Jain khana milega kya? Aur parking hai?"], ["b", "Ji haan, Jain khana milta hai, bas order ke time bata dijiye. Parking bhi free hai."], ["c", "Check-in kitne baje?"], ["b", "Check-in dopahar 1 baje se hai. Aapka swagat hai!"]] },
      },
      {
        name: "Too few Google reviews",
        today: "Guests choose by star rating, but only the unhappy ones take the time to write.",
        solution: "Put a QR on the table or in the room. AI helps the guest find the words, and they post it on Google.",
        feature: "reviews",
        visual: reviewSteps("On the table, bill or room card"),
      },
      {
        name: "Quiet days and off season",
        today: "Weekdays are slow, and past guests have no reason to think of you.",
        solution: "Send past guests a weekday deal or a festival menu on WhatsApp, and take their replies in one inbox.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Meera, we loved hosting you! Stay two nights this month and breakfast is on us. Reply STAY to know more."], ["c", "STAY"], ["b", "Wonderful! Which dates are you thinking of?"], ["c", "Next weekend, 2 people"]] },
      },
    ],
    features: [
      { key: "qrOrdering", text: "A QR code on every table opens your menu with photos, veg marks and prices. Guests order without waiting for a waiter." },
      { key: "kitchen", text: "New, preparing and ready orders on one live screen, with a sound alert and one-tap status updates." },
      { key: "tableService", text: "Guests call a waiter, ask for water or the bill from their phone. Track every table as available, occupied, reserved or cleaning." },
      { key: "restaurantPayments", text: "GST and service charge added for you. Take cash, card or UPI, split payments, give discounts and record refunds." },
      { key: "orderUpdates", text: "Guests get WhatsApp messages when the order is received, accepted and ready. Staff get new-order and table alerts." },
      { key: "guestFeedback", text: "Guests rate food and service after the meal. Happy guests are sent to your Google review page." },
      { key: "restaurantSales", text: "Revenue, average order, best-selling dishes and your busiest hours, for today or the last 90 days." },
      { key: "ai", text: "Answers menu, timing and facility questions in any language." },
      { key: "flows", text: "Collects dates, guests and room type before handing over." },
      { key: "broadcast", text: "Festival menus and stay offers to past guests." },
      { key: "inbox", text: "Front desk and kitchen team on one number." },
      { key: "sheets", text: "Bookings copied to your Google Sheet as they arrive." },
    ],
    faqs: [
      { q: "Do guests need to download an app to order?", a: "No. Guests scan the QR code on their table and the menu opens in their phone's browser. They can order, call staff, track the order and pay from there." },
      { q: "Can my kitchen and floor staff see orders as they come in?", a: "Yes. Live Orders and the Kitchen Display update on their own and play a sound for new orders. Staff can also take orders for a table or a takeaway from the dashboard." },
      { q: "How do guests pay?", a: "You choose the payment methods: cash, card, UPI or others. If you add your UPI ID, guests get a pay button that opens any UPI app with the amount filled in. Staff record each payment, and partial and split payments are tracked." },
      { q: "Can I turn off ordering or mark a dish as sold out?", a: "Yes. Mark any dish unavailable in one tap and guests see it as sold out, so it can't be ordered. You can also pause QR ordering for the whole restaurant, or accept new orders automatically." },
      { q: "What if a QR code is copied or misused?", a: "Each table's QR code uses a private link. You can create a new code for any table at any time, and the old printed code stops working straight away." },
      { q: "Does it confirm rooms or tables by itself?", a: "The reservation flow collects the details, and your team confirms availability. That way you never promise a room you don't have." },
    ],
  },

  "travel-and-events": {
    metaTitle: "WhatsApp CRM for Travel Agents and Event Planners",
    metaDescription: "Reply to trip and event enquiries quickly, follow up on quotes, track every booking and reach past customers on WhatsApp.",
    title: "Win the trip before",
    accent: "they compare prices",
    subtitle: "Reply first, follow up on every quote and keep each trip or event moving.",
    business: "Wander Trails",
    customers: "customers",
    problems: [
      {
        name: "Enquiries need a quick answer",
        today: "People message five agents at once. The one who replies first usually gets the conversation.",
        solution: "AI answers straight away with your packages and prices, and collects the dates and number of people.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "Goa package for 4 in January?"], ["b", "Yes! Our 4 day Goa trip is ₹14,500 per person with hotel and breakfast. Which dates in January, and which city would you start from?"], ["c", "10th, from Pune"], ["b", "Great, 10 January from Pune for 4 people. May I have your name, so our team can send the plan?"]] },
      },
      {
        name: "Quotes sent, then silence",
        today: "You spend an hour making a plan. The customer says they will discuss it, and you forget to ask again.",
        solution: "When a customer goes quiet, polite follow-ups go out the same day, and stop the moment they reply.",
        feature: "followup",
        visual: { kind: "chat", lines: [["c", "Ok, I'll discuss at home"], ["n", "3 hours later"], ["b", "Hi Rahul, did your family like the Goa plan? I can change the hotel or dates if you wish."], ["c", "Can we add one more day?"], ["b", "Of course. I'll ask the team to send you the 5 day plan."]] },
      },
      {
        name: "Too many trips to track",
        today: "Every trip is at a different stage, and the details are spread over chats, calls and notebooks.",
        solution: "Keep each trip or event as a card with its value and next step, and move it along your own stages.",
        feature: "crm",
        visual: { kind: "list", title: "Trips this month", rows: [{ name: "Rahul, Goa", detail: "4 people, January", tag: "Quote sent" }, { name: "Sharma wedding", detail: "250 guests", tag: "Negotiation", tone: "warn" }, { name: "Iyer family, Kerala", detail: "6 people", tag: "Advance paid", tone: "good" }, { name: "Infra Ltd offsite", detail: "40 people", tag: "New" }] },
      },
      {
        name: "Past customers book elsewhere",
        today: "They enjoyed the last trip, but next summer they search online again.",
        solution: "Tag customers by the kind of trip they like, and send the next one to them first.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Meera, you loved Kerala with us! Our Coorg monsoon trip opens today, 3 days from ₹9,900."], ["c", "Looks nice. Any kids discount?"], ["b", "Yes, children under 8 travel at half price. How many of you would be going?"]] },
      },
    ],
    features: [
      { key: "ai", text: "Shares packages, prices and inclusions right away." },
      { key: "followup", text: "Gentle nudges after a quote, stopped by any reply." },
      { key: "crm", text: "Every trip and event on one board with its value." },
      { key: "broadcast", text: "New trips to customers who like that kind of holiday." },
      { key: "flows", text: "Collects dates, city and group size in chat." },
      { key: "reviews", text: "Ask for a Google review when the trip ends." },
    ],
    faqs: [
      { q: "Can AI make a full itinerary?", a: "It shares the packages and details you have added. For a custom plan it collects the requirements and passes them to your team." },
      { q: "How often are customers followed up?", a: "Up to three times in the 24 hours after their last message, only in the daytime, and never after they say no. You can switch it off." },
    ],
  },

  automotive: {
    metaTitle: "WhatsApp Software for Garages and Auto Dealers",
    metaDescription: "Remind customers when service is due, take workshop bookings on WhatsApp and follow up every quote and test drive.",
    title: "More cars in the bay,",
    accent: "fewer calls",
    subtitle: "Bring customers back when service is due, take bookings while you work and follow up every quote.",
    business: "AutoCare Garage",
    customers: "vehicle owners",
    problems: [
      {
        name: "Customers forget their service",
        today: "The sticker on the windscreen fades, and the customer goes wherever is nearest.",
        solution: "Tag customers by the month their service is due, and send each one a WhatsApp reminder with a booking link.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Kabir, your car's 6 month service is due this month. Book a time that suits you here, or just reply to this message."], ["c", "Saturday morning?"], ["b", "Saturday 10:00 AM is free. Shall I book it for you?"], ["c", "Yes"]] },
      },
      {
        name: "Your hands are under a bonnet",
        today: "Calls come while you are working, and a missed call is a missed job.",
        solution: "AI answers prices and timings, books a free time and sends the confirmation. You keep working.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "Full service price for a Swift?"], ["b", "A full service for the Swift is ₹3,499 with oil and filter. Would you like to book?"], ["c", "Tomorrow 11, name is Imran"], ["b", "✅ Booking confirmed\n👤 Imran\n📅 Tomorrow, 11:00 AM\n🎟️ Queue No: 2"]] },
      },
      {
        name: "Quote requests lack details",
        today: "\"How much for a dent?\" You need five more messages before you can give a price.",
        solution: "A quote flow asks what is needed, where and when, then gives your team everything in one go.",
        feature: "flows",
        visual: { kind: "chat", lines: [["c", "Quote"], ["b", "Sure! What work do you need done?"], ["c", "Dent on the left door, Honda City"], ["b", "When would you like it done?"], ["c", "This week"], ["n", "Complete request sent to your team"]] },
      },
      {
        name: "New drivers don't trust you yet",
        today: "People pick a garage by its Google rating, and your happy customers rarely write one.",
        solution: "Hand over the keys with a QR card. AI helps the customer write, and they post it on Google.",
        feature: "reviews",
        visual: reviewSteps("On the key tag or invoice"),
      },
    ],
    features: [
      { key: "broadcast", text: "Service-due and insurance reminders to the right owners." },
      { key: "ai", text: "Answers service prices and timings while you work." },
      { key: "booking", text: "Customers book a service or test drive from a link." },
      { key: "flows", text: "Collects the job details before you quote." },
      { key: "crm", text: "Follow test drives and big repairs until they close." },
      { key: "reviews", text: "A QR on the invoice for Google reviews." },
    ],
    faqs: [
      { q: "Are service reminders automatic?", a: "You choose the group, for example everyone tagged for this month, and send or schedule one campaign. Each owner gets a personal message." },
      { q: "Does it suit a car or bike dealer?", a: "Yes. Dealers use it for enquiries from ads, test drive bookings and following up on quotes." },
    ],
  },

  "home-services": {
    metaTitle: "WhatsApp Software for Home Service Businesses",
    metaDescription: "Capture every plumbing, electrical, cleaning and repair enquiry on WhatsApp, get the job details up front and keep your team in step.",
    title: "Never lose a job to",
    accent: "a missed call",
    subtitle: "Customers send a photo or voice note, AI replies, and your team gets a clear job.",
    business: "FixRight Services",
    customers: "customers",
    problems: [
      {
        name: "You're on a job when they call",
        today: "You can't answer with a drill in your hand, and an urgent customer calls the next number.",
        solution: "AI replies in seconds. It understands voice notes and photos too, so customers can explain the problem their own way.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "🎤 Voice note: the kitchen tap is leaking, can someone come today?"], ["b", "Sorry to hear that! A tap repair visit is ₹299. We have 4:00 PM or 6:00 PM free today. Which one, and may I have your name?"], ["c", "4 pm, Sunita"], ["b", "✅ Booking confirmed\n👤 Sunita\n📅 Today, 4:00 PM"]] },
      },
      {
        name: "Visits with missing details",
        today: "Your technician reaches the house and finds it is a different job, with the wrong tools in the bag.",
        solution: "A quote flow asks what is wrong, the area and the preferred time before anyone sets out.",
        feature: "flows",
        visual: { kind: "chat", lines: [["c", "Quote"], ["b", "Happy to help! What needs to be fixed?"], ["c", "2 AC units, not cooling"], ["b", "Which area are you in?"], ["c", "Kothrud"], ["b", "And when should we come?"], ["c", "Tomorrow morning"], ["n", "Complete job sent to your team"]] },
      },
      {
        name: "Jobs get mixed up",
        today: "Jobs are passed on by phone. Two people go to one house, and nobody goes to another.",
        solution: "All customer chats are in one inbox. Assign each to a team member and leave notes everyone can see.",
        feature: "inbox",
        visual: { kind: "list", title: "Today's jobs", rows: [{ name: "Sunita, tap repair", detail: "Kothrud, 4:00 PM", tag: "Ganesh", tone: "good" }, { name: "Mr. Patil, AC service", detail: "Baner, 11:00 AM", tag: "Salim", tone: "good" }, { name: "Green Heights, wiring", detail: "Note: call the guard first", tag: "Unassigned", tone: "warn" }] },
      },
      {
        name: "Work comes in waves",
        today: "Summer is too busy and the rest of the year is slow, with past customers sitting in your phone.",
        solution: "Tag customers by the service they used, and message them before the next season starts.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Sunita, summer is close! Get your AC serviced this month for ₹499, before the rush."], ["c", "Ok for 2 ACs?"], ["b", "Yes, ₹499 for each unit. Which day suits you?"]] },
      },
    ],
    features: [
      { key: "ai", text: "Understands voice notes and photos, and replies at once." },
      { key: "flows", text: "Collects the problem, area and time for every job." },
      { key: "inbox", text: "Assign jobs to technicians and share notes." },
      { key: "booking", text: "Customers pick a free time from your link." },
      { key: "broadcast", text: "Seasonal service offers to past customers." },
      { key: "reviews", text: "Ask for a Google review when the job is done." },
    ],
    faqs: [
      { q: "Can two jobs be booked at the same time?", a: "The booking page takes one booking for each time slot. Your team can arrange overlapping jobs in the chat." },
      { q: "Do my technicians need logins?", a: "Only those who reply to customers. Invite them from Settings, and they share the same WhatsApp number." },
    ],
  },

  "professional-services": {
    metaTitle: "WhatsApp CRM for CAs, Lawyers, Consultants and Agencies",
    metaDescription: "Answer routine client questions, book consultations, track proposals and send deadline notices to clients on WhatsApp.",
    title: "More time for clients,",
    accent: "less time on chats",
    subtitle: "Routine questions answer themselves, consultations book themselves and no proposal is forgotten.",
    business: "Shah & Associates",
    customers: "clients",
    problems: [
      {
        name: "Routine questions interrupt work",
        today: "Which documents do I need? What do you charge? Each answer takes five minutes away from paid work.",
        solution: "AI answers with the information you approve. It is told not to give legal, tax or financial advice, and to pass those questions to you.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "Which papers do you need for my tax return?"], ["b", "Please keep your PAN, Aadhaar, Form 16 and bank statements ready. You can send them in this chat."], ["c", "Should I choose the old or the new tax regime?"], ["b", "That depends on your income and investments, so our CA should guide you. Shall I ask them to reply here?"]] },
      },
      {
        name: "Fixing one meeting takes ten messages",
        today: "Are you free on Tuesday? No, Wednesday? It goes back and forth all day.",
        solution: "Share your booking link. Clients see only your free times and choose one, and you both have it in writing.",
        feature: "booking",
        visual: { kind: "chat", lines: [["b", "You can choose a consultation time here: chatnexgen.online/book/shah-associates"], ["n", "Client picks Wednesday, 4:00 PM"], ["b", "✅ Booking confirmed\n🛎️ Tax consultation\n📅 Wednesday, 4:00 PM"], ["c", "Perfect, see you"]] },
      },
      {
        name: "Proposals are forgotten",
        today: "You send a proposal and get busy. A month later, the client has signed with someone else.",
        solution: "Every prospect sits on a pipeline from lead to contract, so you see at a glance who is waiting.",
        feature: "crm",
        visual: { kind: "list", title: "Your pipeline", rows: [{ name: "Nova Foods", detail: "GST registration", tag: "Discovery call" }, { name: "Bluebird Studio", detail: "Yearly accounts", tag: "Proposal sent", tone: "warn" }, { name: "Deshpande Traders", detail: "Audit", tag: "Contract" }, { name: "Orbit Labs", detail: "Company setup", tag: "Closed won", tone: "good" }] },
      },
      {
        name: "Clients miss deadlines",
        today: "Your team calls a hundred clients before every due date, and some are still late.",
        solution: "Send the due date to every tagged client in one go, with each client's name, and see who has read it.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Dear Mr. Deshpande, your GST return is due on the 20th. Please send us your sales and purchase bills by the 15th."], ["c", "Sending tomorrow"], ["n", "The reply appears in your team inbox"]] },
      },
    ],
    features: [
      { key: "ai", text: "Answers routine questions with information you approve." },
      { key: "booking", text: "Clients choose a consultation time themselves." },
      { key: "crm", text: "A ready-made pipeline, from lead to contract." },
      { key: "broadcast", text: "Due dates and updates to the right clients." },
      { key: "inbox", text: "Partners and juniors on one number, with notes." },
      { key: "sheets", text: "Bookings copied to your Google Sheet as they arrive." },
    ],
    faqs: [
      { q: "Will AI give advice in my name?", a: "It is instructed not to give legal, tax, medical or financial advice. It answers from what you enter and hands other questions to your team." },
      { q: "Can I turn AI off for a client?", a: "When you or your team reply in a chat, AI stays quiet there. You can also switch it off completely." },
    ],
  },

  "pet-services": {
    metaTitle: "WhatsApp Software for Pet Grooming, Boarding and Training",
    metaDescription: "Take pet grooming bookings on WhatsApp, answer boarding questions, remind owners when grooming is due and earn more reviews.",
    title: "Happy pets and a",
    accent: "full booking list",
    subtitle: "Book grooming on WhatsApp, answer worried owners quickly and bring them back on time.",
    business: "Happy Paws",
    customers: "pet owners",
    problems: [
      {
        name: "You can't reply mid-groom",
        today: "With a wet dog in your arms, the phone has to wait. The owner does not.",
        solution: "AI shares your prices, books a free time and confirms it on WhatsApp while you work.",
        feature: "ai",
        visual: { kind: "chat", lines: [["c", "How much to groom a golden retriever?"], ["b", "Full grooming for a golden retriever is ₹1,400, and it takes about 2 hours. When would you like to come?"], ["c", "Sunday 11 am, Rhea"], ["b", "✅ Booking confirmed\n👤 Rhea\n📅 Sunday, 11:00 AM\n🎟️ Queue No: 1"]] },
      },
      {
        name: "Owners forget grooming is due",
        today: "Most pets need a visit every few weeks, but owners remember only when the coat is matted.",
        solution: "Tag owners by when they last came, and send a friendly reminder with the booking link.",
        feature: "broadcast",
        visual: { kind: "chat", lines: [["b", "Hi Rhea, it has been 6 weeks since the last groom! 🐾 Book this week and the nail trim is free."], ["c", "Saturday?"], ["b", "Saturday has 10:00 AM and 3:00 PM free. Which do you prefer?"]] },
      },
      {
        name: "Boarding needs many questions",
        today: "Dates, breed, food, vaccinations. Every boarding enquiry is a long chat.",
        solution: "A chat flow collects the details one by one, then your team confirms the stay.",
        feature: "flows",
        visual: { kind: "chat", lines: [["c", "Boarding"], ["b", "We'd love to have them! What is your pet's name and breed?"], ["c", "Bruno, beagle"], ["b", "Which dates do you need?"], ["c", "24 to 28 December"], ["b", "Are Bruno's vaccinations up to date?"], ["c", "Yes"], ["n", "Complete request sent to your team"]] },
      },
      {
        name: "New owners need proof",
        today: "People hesitate to leave their pet with a stranger, and you have only a few reviews.",
        solution: "Show a QR at pick-up, when the owner is happiest. AI helps them write, and they post it on Google.",
        feature: "reviews",
        visual: reviewSteps("At the desk, at pick-up time"),
      },
    ],
    features: [
      { key: "ai", text: "Shares prices by breed and size, and books the visit." },
      { key: "booking", text: "Owners choose a free time from your link or QR code." },
      { key: "broadcast", text: "Grooming-due reminders and festival offers." },
      { key: "flows", text: "Collects boarding details before you confirm." },
      { key: "reviews", text: "A pick-up QR for Google reviews." },
      { key: "inbox", text: "Send owners photo updates from one shared number." },
    ],
    faqs: [
      { q: "Can I keep notes about each pet?", a: "Yes. Add notes and tags to the owner's contact, such as breed, temperament or allergies, and your team sees them beside the chat." },
      { q: "Is it suitable for a vet clinic?", a: "Vets can use bookings, AI replies and campaigns. The medical record and prescription features are made for human clinics." },
    ],
  },
};

/** Answers that are the same for every industry; shown after its own. */
export const COMMON_FAQS = [
  { q: "Do my customers need to install anything?", a: "No. They use the WhatsApp they already have. Booking and review pages open in the phone's browser." },
  { q: "Can you set it up for us?", a: "Yes. Set it up yourself on the Self-Managed plan, or choose the Fully Managed plan and our team will do it for you." },
];

export const GET_STARTED = [
  { title: "Connect your number", text: "Link your business number to the official WhatsApp Business API from your dashboard." },
  { title: "Add your details", text: "Enter your services, prices, timings and common questions. Or upload a brochure and let AI fill them in." },
  { title: "Share your link", text: "Put your WhatsApp and booking QR code on your counter, bills and social pages, and start replying." },
];
