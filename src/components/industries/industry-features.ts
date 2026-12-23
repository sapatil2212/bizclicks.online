import {
  BarChart3, BellRing, Bot, CalendarCheck, ChefHat, CreditCard, HandPlatter, Inbox, KanbanSquare, Megaphone, MessageSquareHeart, MessagesSquare,
  QrCode, ScanLine, Sheet, Smartphone, UsersRound, type LucideIcon,
} from "lucide-react";
import { CLINIC_FEATURES, clinicHref, type ClinicSlug } from "@/components/features/clinic/clinic-nav";
import type { FeatureKey } from "./industry-content";

export interface IndustryFeature {
  name: string;
  icon: LucideIcon;
  /** Page that explains the feature; left out when the only page is about clinics. */
  href?: string;
}

const clinic = (slug: ClinicSlug): IndustryFeature => {
  const f = CLINIC_FEATURES.find((x) => x.slug === slug)!;
  return { name: f.name, icon: f.icon, href: clinicHref(slug) };
};

export const INDUSTRY_FEATURES: Record<FeatureKey, IndustryFeature> = {
  ai: { name: "AI replies", icon: Bot, href: "/ai-automation" },
  booking: { name: "Booking link and QR", icon: CalendarCheck },
  broadcast: { name: "WhatsApp campaigns", icon: Megaphone, href: "/whatsapp-broadcast" },
  inbox: { name: "Shared team inbox", icon: Inbox, href: "/shared-team-inbox" },
  crm: { name: "Leads and pipelines", icon: KanbanSquare, href: "/crm" },
  reviews: { name: "Google reviews", icon: QrCode, href: "/qr-codes" },
  flows: { name: "Chat flows", icon: MessagesSquare, href: "/ai-automation" },
  followup: { name: "Automatic follow-ups", icon: BellRing, href: "/ai-automation" },
  members: { name: "Members and packages", icon: UsersRound },
  sheets: { name: "Google Sheets", icon: Sheet, href: "/integrations" },
  clinicBooking: clinic("appointment-booking"),
  receptionist: clinic("ai-receptionist"),
  reminders: clinic("reminders"),
  queue: clinic("live-queue"),
  consultation: clinic("consultation"),
  prescriptions: clinic("digital-prescriptions"),
  records: clinic("patient-records"),
  staff: clinic("staff-and-doctors"),
  // Restaurant module (src/server/services/restaurant); explained on the hotels and restaurants page.
  qrOrdering: { name: "QR table ordering", icon: ScanLine },
  kitchen: { name: "Live orders and kitchen display", icon: ChefHat },
  tableService: { name: "Tables and staff requests", icon: HandPlatter },
  restaurantPayments: { name: "Bills, UPI and payments", icon: CreditCard },
  orderUpdates: { name: "WhatsApp order updates", icon: Smartphone },
  guestFeedback: { name: "Feedback and reviews", icon: MessageSquareHeart },
  restaurantSales: { name: "Sales and analytics", icon: BarChart3 },
};
