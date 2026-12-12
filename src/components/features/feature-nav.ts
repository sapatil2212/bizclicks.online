import { BarChart3, Bot, Inbox, KanbanSquare, Megaphone, Plug, QrCode, type LucideIcon } from "lucide-react";
import { CLINIC_FEATURES, clinicHref, type ClinicSlug } from "./clinic/clinic-nav";

export interface FeatureLink {
  name: string;
  desc: string;
  href: string;
  icon: LucideIcon;
}

const clinic = (...slugs: ClinicSlug[]): FeatureLink[] =>
  slugs.map((slug) => {
    const f = CLINIC_FEATURES.find((x) => x.slug === slug)!;
    return { name: f.name, desc: f.desc, href: clinicHref(slug), icon: f.icon };
  });

/** Every feature, in one list: the Features menu, the /features page and the "More features" links all use it. */
export const FEATURES: FeatureLink[] = [
  { name: "WhatsApp Broadcast", desc: "Personal messages to your whole list", href: "/whatsapp-broadcast", icon: Megaphone },
  { name: "AI Automation", desc: "AI replies, chatbot flows and follow-ups", href: "/ai-automation", icon: Bot },
  { name: "Shared Team Inbox", desc: "One WhatsApp number for your whole team", href: "/shared-team-inbox", icon: Inbox },
  { name: "CRM and Pipelines", desc: "Leads, tags and deals in one place", href: "/crm", icon: KanbanSquare },
  { name: "Analytics", desc: "Delivery, read and reply rates per campaign", href: "/analytics", icon: BarChart3 },
  ...clinic("appointment-booking", "ai-receptionist", "reminders", "live-queue"),
  { name: "QR Codes and Standees", desc: "Booking, Google review and social QR codes", href: "/qr-codes", icon: QrCode },
  ...clinic("consultation", "digital-prescriptions", "patient-records", "staff-and-doctors"),
  { name: "Integrations", desc: "Connect your tools, webhooks and payments", href: "/integrations", icon: Plug },
];
