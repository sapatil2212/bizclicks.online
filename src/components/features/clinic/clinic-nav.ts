import { BellRing, Bot, CalendarCheck, ClipboardList, FileSignature, MonitorPlay, Stethoscope, UserCog, type LucideIcon } from "lucide-react";

/**
 * Clinic features listed in the site's Features menu. Each has a page at
 * /features/<slug>; its copy lives in clinic-content.ts and its
 * interactive demo in demos/. Kept small because the navbar loads it on every page.
 */
export const CLINIC_FEATURES = [
  { slug: "appointment-booking", name: "Appointment Booking", desc: "Booking link, QR code and confirmation", icon: CalendarCheck },
  { slug: "live-queue", name: "Live Queue", desc: "Tokens, TV screen and patient tracking", icon: MonitorPlay },
  { slug: "reminders", name: "Reminders and Follow-ups", desc: "Reminders, thank-yous and rebooking", icon: BellRing },
  { slug: "ai-receptionist", name: "AI Receptionist", desc: "Answers and books patients, day or night", icon: Bot },
  { slug: "consultation", name: "Consultation and Voice Rx", desc: "Speak, review and sign the prescription", icon: Stethoscope },
  { slug: "digital-prescriptions", name: "Digital Prescriptions", desc: "Branded PDF on WhatsApp with a verify QR", icon: FileSignature },
  { slug: "patient-records", name: "Patient Records", desc: "History, allergies and past visits in one place", icon: ClipboardList },
  { slug: "staff-and-doctors", name: "Staff and Doctors", desc: "Separate logins and emergency leave handling", icon: UserCog },
] as const satisfies readonly { slug: string; name: string; desc: string; icon: LucideIcon }[];

export type ClinicSlug = (typeof CLINIC_FEATURES)[number]["slug"];

export const clinicHref = (slug: ClinicSlug) => `/features/${slug}`;
