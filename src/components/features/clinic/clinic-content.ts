import type { ClinicSlug } from "./clinic-nav";

export interface ClinicContent {
  /** <title> and meta description. */
  metaTitle: string;
  metaDescription: string;
  /** Hero headline; `accent` is the part shown in green. */
  title: string;
  accent: string;
  subtitle: string;
  /** One line above the demo telling the visitor what to do. */
  tryIt: string;
  steps: { title: string; text: string }[];
  benefits: { title: string; text: string }[];
  faqs: { q: string; a: string }[];
}

/**
 * Page copy. Every claim here matches what the product does today (reminder
 * times, what staff can see, what the QR code shows...), so check the feature
 * before changing one.
 */
export const CLINIC_CONTENT: Record<ClinicSlug, ClinicContent> = {
  "appointment-booking": {
    metaTitle: "Online Appointment Booking for Clinics with WhatsApp",
    metaDescription: "Let patients book a doctor from a link, a QR code or WhatsApp. Only real free slots are shown, and the confirmation with a queue number arrives on WhatsApp.",
    title: "Patients book themselves,",
    accent: "day or night",
    subtitle: "Share one link or QR code. Patients pick a doctor and a free time, and the confirmation lands on their WhatsApp with a queue number.",
    tryIt: "Book a visit the way your patient would. Watch their WhatsApp and your appointment list.",
    steps: [
      { title: "Set doctor timings once", text: "Add working days, hours and slot length for each doctor. Days off and leaves close by themselves." },
      { title: "Share your link or QR", text: "Put it on your signboard, visiting card, Google profile or website. Nothing to install." },
      { title: "Bookings appear live", text: "Each one shows up on your appointment list with a queue number, and the patient is confirmed on WhatsApp." },
    ],
    benefits: [
      { title: "Only real free slots", text: "Patients see the times that are actually open for that doctor, so two people never land on the same slot." },
      { title: "Departments and doctors", text: "With several departments, the patient picks one first and sees only its doctors." },
      { title: "Walk-ins fit in too", text: "Reception can add a walk-in from the same screen, and it joins the same day's queue." },
      { title: "Easy to move or cancel", text: "Reschedule or cancel in a couple of clicks. The patient gets the new details on WhatsApp." },
    ],
    faqs: [
      { q: "Do patients need an app or an account?", a: "No. The booking page opens in any phone browser from your link or QR code." },
      { q: "Can patients also book by chatting on WhatsApp?", a: "Yes. The AI receptionist can take the whole booking in the chat, using the same free slots." },
      { q: "What happens when a doctor is on leave?", a: "Those dates close on the booking page straight away. If patients were already booked, emergency leave cancels their visits and tells them on WhatsApp." },
      { q: "Can each doctor have different timings?", a: "Yes. Every doctor has their own working days, hours and slot length." },
    ],
  },
  "live-queue": {
    metaTitle: "Clinic Queue Management with Live Token Display",
    metaDescription: "Run your clinic queue with tokens, a waiting-room TV screen and a private WhatsApp link where each patient sees how many people are ahead of them.",
    title: "A calm waiting room with a",
    accent: "live token queue",
    subtitle: "Reception calls the next patient with one press. The waiting-room screen and every patient's phone update at the same moment.",
    tryIt: "Press Done and call next. The TV and the patient's phone follow along.",
    steps: [
      { title: "Every booking gets a number", text: "Tokens follow the doctor's schedule for the day, so the order is clear to everyone." },
      { title: "Reception runs the queue", text: "Call in, mark done, mark a no-show or put a late patient back in line." },
      { title: "Patients follow from anywhere", text: "A private WhatsApp link shows the number being seen now and how many are ahead." },
    ],
    benefits: [
      { title: "Waiting-room screen", text: "Open the display link on any TV or tablet. It refreshes by itself and hides patient names." },
      { title: "A queue for each doctor", text: "Doctors run side by side without mixing up their patients." },
      { title: "Fewer people crowding the desk", text: "Patients can wait outside or at home, and walk in when their number is close." },
      { title: "Late patients handled", text: "A no-show who turns up can go back in the queue in one click." },
    ],
    faqs: [
      { q: "What do I need for the waiting-room screen?", a: "Any TV, tablet or computer with a browser. Open your clinic's display link and leave it running." },
      { q: "Can other patients see someone's name?", a: "No. The public screen and the patient link show queue numbers, and names are masked." },
      { q: "Does the patient need to install anything?", a: "No. The link arrives on WhatsApp after booking and opens in the browser." },
      { q: "Can a doctor run their own queue?", a: "Yes. Doctors see only their own queue when they log in, and can call patients from their room." },
    ],
  },
  reminders: {
    metaTitle: "Automatic WhatsApp Appointment Reminders for Clinics",
    metaDescription: "Send WhatsApp reminders one day, two hours and one hour before each visit, then thank-you, check-in and follow-up messages, without any staff work.",
    title: "Fewer missed visits with",
    accent: "automatic reminders",
    subtitle: "Patients are reminded before the visit, thanked after it and invited back when a follow-up is due. Your staff do nothing.",
    tryIt: "Choose what happens to the visit, then press Play to see every message the patient gets.",
    steps: [
      { title: "Choose the reminder times", text: "One day, two hours and one hour before are on by default. Add 30 minutes before if you like." },
      { title: "Approve the messages once", text: "Ready-made WhatsApp templates are included. Send them for Meta's approval from your dashboard." },
      { title: "Messages send themselves", text: "Each one goes out at the right time, once, and stops if the visit is cancelled." },
    ],
    benefits: [
      { title: "Missed visits become new bookings", text: "A no-show gets a polite message with your booking link." },
      { title: "More Google reviews", text: "The thank-you message can carry your review link while the visit is still fresh." },
      { title: "Follow-ups that happen", text: "See every follow-up that is due or overdue, and invite the patient in one click." },
      { title: "A caring check-in", text: "Two days after the visit, patients are asked how they feel and can reply to your team." },
    ],
    faqs: [
      { q: "Can I change when reminders go out?", a: "Yes. Switch the one-day, two-hour, one-hour and 30-minute reminders on or off in settings." },
      { q: "Why do some messages need Meta's approval?", a: "WhatsApp asks businesses to use an approved template when the patient has not messaged in the last 24 hours. The templates are ready-made, so you only press send for approval." },
      { q: "What if the patient cancels?", a: "Reminders for that visit stop automatically." },
      { q: "Can staff send a reminder by hand?", a: "Yes. There is a reminder button on every upcoming appointment." },
    ],
  },
  "ai-receptionist": {
    metaTitle: "AI Receptionist for Clinics on WhatsApp",
    metaDescription: "An AI receptionist that answers patient questions and books, moves or cancels appointments on WhatsApp in English, Hindi, Marathi and Hinglish.",
    title: "A receptionist who",
    accent: "never misses a message",
    subtitle: "The AI answers questions, finds a free slot and books the visit on WhatsApp. When a patient wants a person, it calls your team.",
    tryIt: "You are the patient. Tap a reply and see how the receptionist handles it.",
    steps: [
      { title: "Teach it your clinic", text: "Add your services, timings, doctors and common questions, or upload a document it can learn from." },
      { title: "Test it yourself", text: "Chat with it privately until you are happy with the answers." },
      { title: "Switch it on", text: "It replies on your clinic's WhatsApp number. Your team can step into any chat." },
    ],
    benefits: [
      { title: "Talks like a person", text: "Patients can give their name, doctor and time in one message. It only asks for what is missing." },
      { title: "Their own language", text: "It understands English, Hindi, Marathi and Hinglish, including everyday words like kal or shaam." },
      { title: "Books real slots", text: "It checks the doctor's free times, so there is nothing for staff to fix later." },
      { title: "Knows when to stop", text: "If a patient asks for a person, your staff are notified and take over the chat." },
    ],
    faqs: [
      { q: "Will it give medical advice?", a: "It is set up for the front desk: timings, services, doctors and bookings. Your team handles medical questions." },
      { q: "Can patients reschedule or cancel with it?", a: "Yes. It can find the patient's appointment and move or cancel it in the chat." },
      { q: "Can my staff reply themselves?", a: "Yes. Every chat is in your team inbox, and staff can take over at any time." },
      { q: "Does it use my own WhatsApp number?", a: "Yes. It works on your clinic's number through the official WhatsApp Business API." },
    ],
  },
  consultation: {
    metaTitle: "Voice to Prescription Software for Doctors",
    metaDescription: "Doctors speak, AI drafts the prescription, and nothing is final until the doctor confirms each line. Includes allergy warnings, vitals and patient history.",
    title: "Speak the prescription,",
    accent: "then sign it",
    subtitle: "Talk to your patient as usual. AI drafts the diagnosis, medicines and advice, and you confirm every line before signing.",
    tryIt: "Start the dictation, check each line and sign. Look out for the allergy warning.",
    steps: [
      { title: "Open the patient", text: "Their history, allergies and the details they gave while booking are already on the screen." },
      { title: "Speak or type", text: "Record the consultation, give a chief complaint for an AI draft, or type it all yourself." },
      { title: "Confirm and sign", text: "Review each line. Once signed, the PDF goes to the patient on WhatsApp." },
    ],
    benefits: [
      { title: "The doctor decides", text: "AI lines are only suggestions. The prescription cannot be signed until each one is confirmed or removed." },
      { title: "Allergy warnings", text: "A suggested medicine that matches a recorded allergy is flagged before you confirm it." },
      { title: "Speak naturally", text: "Dictate in Hindi, Marathi, English or a mix. The prescription is written in English." },
      { title: "Next patient in one click", text: "The day's queue sits beside the consultation, so you never leave the screen." },
    ],
    faqs: [
      { q: "Can AI send a prescription on its own?", a: "No. Every AI line stays unconfirmed until the doctor approves it, and only a doctor or the clinic admin can sign." },
      { q: "Do I have to use voice?", a: "No. Type everything, start from a saved template, or ask for a draft from the chief complaint." },
      { q: "What if I spot a mistake after signing?", a: "You can reopen the prescription, correct it and sign it again." },
      { q: "Can doctors see each other's patients?", a: "Each doctor's login shows their own appointments and consultations." },
    ],
  },
  "digital-prescriptions": {
    metaTitle: "Digital Prescription Software with WhatsApp Delivery",
    metaDescription: "Create branded prescription PDFs with your logo, stamp and signature, send them on WhatsApp, and let anyone verify them with a QR code.",
    title: "Prescriptions that look like",
    accent: "your clinic",
    subtitle: "Add your logo, colour, stamp and signature. Patients get a clear PDF on WhatsApp that a pharmacy can verify by scanning.",
    tryIt: "Change the name, colour and style, then send it and scan the QR code.",
    steps: [
      { title: "Design it once", text: "Upload your logo and stamp, choose a colour and header style, and see a live preview." },
      { title: "Doctors add signatures", text: "Each doctor uploads their own signature and registration details." },
      { title: "Sign and it is sent", text: "Signing creates the PDF and sends it to the patient's WhatsApp." },
    ],
    benefits: [
      { title: "Easy to read", text: "Medicines, timings and instructions in a clean table, so there is no handwriting to guess." },
      { title: "Proof it is genuine", text: "The QR code opens a page showing the prescription number, date, clinic and doctor." },
      { title: "Private by design", text: "The verify page shows only the patient's initials, never their medicines or diagnosis." },
      { title: "Never lost", text: "Patients have it in WhatsApp. Staff can print it or send it again at any time." },
    ],
    faqs: [
      { q: "What does the QR code show?", a: "It confirms that the prescription is genuine, with its number, date, clinic and doctor. Patient details stay private." },
      { q: "Can I still print prescriptions?", a: "Yes. Download or print the same PDF from the patient's record." },
      { q: "Does each doctor have their own signature?", a: "Yes. Clinic branding is shared, and the signature is the doctor's own." },
      { q: "What if the message does not reach the patient?", a: "You can see whether it was sent, and resend it in one click." },
    ],
  },
  "patient-records": {
    metaTitle: "Patient Records Software for Clinics",
    metaDescription: "Keep patient details, allergies, visits and prescriptions together. Find any patient in seconds, and keep medical notes hidden from front-desk staff.",
    title: "Every patient's story,",
    accent: "in one place",
    subtitle: "Search by name, phone or patient ID and see visits, allergies and prescriptions together. Front-desk staff see only what they need.",
    tryIt: "Search or filter the list, open a patient, then switch to the reception view.",
    steps: [
      { title: "Records build themselves", text: "A patient is added when they book, and gets a patient ID at their first consultation." },
      { title: "Each visit adds to it", text: "Consultations, vitals and signed prescriptions are saved against the patient." },
      { title: "Find it in seconds", text: "Search and filter instead of opening files and registers." },
    ],
    benefits: [
      { title: "Allergies up front", text: "Known allergies appear on the patient and again when the doctor is prescribing." },
      { title: "The right view for each role", text: "Doctors see medical history. Reception sees contact details and visits." },
      { title: "The full timeline", text: "Past and upcoming appointments with the doctor, date and status." },
      { title: "One tap to chat", text: "Message the patient on WhatsApp from your clinic's number." },
    ],
    faqs: [
      { q: "Can reception read medical notes?", a: "No. Diagnoses, notes and allergies are hidden from staff logins. The admin can allow a person to view and print signed prescriptions." },
      { q: "Do I have to type in every patient?", a: "No. Patients who book online or on WhatsApp are added automatically." },
      { q: "Can I find patients with allergies?", a: "Yes. There is a filter for patients with recorded allergies." },
      { q: "What if a staff member leaves?", a: "Delete or suspend their login. The patients they added stay with your clinic." },
    ],
  },
  "staff-and-doctors": {
    metaTitle: "Clinic Staff and Doctor Management with Leave Handling",
    metaDescription: "Give doctors, reception and billing their own logins with only the features they need. Handle a doctor's emergency leave and tell every patient on WhatsApp.",
    title: "The right access for",
    accent: "everyone in your clinic",
    subtitle: "Doctors, reception and billing each get their own login. When a doctor takes sudden leave, every booked patient is told on WhatsApp.",
    tryIt: "Choose what a staff member can do, or put a doctor on emergency leave.",
    steps: [
      { title: "Add a doctor or staff member", text: "Create their login and choose a role: doctor, reception or billing counter." },
      { title: "Tick what they can use", text: "Appointments, queue, patients, prescriptions or the inbox. Changes apply at once." },
      { title: "Manage it from one page", text: "Edit, suspend or delete a login, and add a doctor's leave from the same screen." },
    ],
    benefits: [
      { title: "Emergency leave in one step", text: "Pick the dates and see who is affected. Visits are cancelled and patients are messaged." },
      { title: "Cancel leave just as easily", text: "Appointments go back to their original times. Patients who already rebooked are left alone." },
      { title: "No one is forgotten", text: "Patients who could not be reached on WhatsApp are marked so your team can call them." },
      { title: "Doctors see their own work", text: "Each doctor's login shows their appointments, queue and patients." },
    ],
    faqs: [
      { q: "Can I limit what reception can see?", a: "Yes. Tick the features for each person. Medical notes and admin pages are always hidden from staff." },
      { q: "What do patients get when a doctor is on leave?", a: "A WhatsApp message saying the visit is cancelled, with an offer to choose another date or doctor." },
      { q: "Can leave cover part of a day?", a: "Leave covers full days. You can shorten it or cancel it at any time." },
      { q: "Does deleting a login delete patients?", a: "No. Patients and appointments stay with the clinic." },
    ],
  },
};
