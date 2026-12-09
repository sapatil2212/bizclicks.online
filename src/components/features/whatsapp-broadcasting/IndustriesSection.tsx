import { Stethoscope, Building2, GraduationCap, ShoppingCart, Plane, Car, Landmark, Store, type LucideIcon } from "lucide-react";
import { SpotlightCard } from "@/components/marketing/spotlight-card";

type Industry = {
  icon: LucideIcon;
  name: string;
  desc: string;
};

const INDUSTRIES: Industry[] = [
  { icon: Stethoscope, name: "Healthcare", desc: "Patient reminders, appointment confirmations and health updates." },
  { icon: Building2, name: "Real Estate", desc: "Property alerts, site visit scheduling and follow-ups." },
  { icon: GraduationCap, name: "Education", desc: "Admission updates, course reminders and student communication." },
  { icon: ShoppingCart, name: "E-commerce", desc: "Order updates, promotions and customer support." },
  { icon: Plane, name: "Travel", desc: "Booking confirmations, itinerary updates and travel alerts." },
  { icon: Car, name: "Automobile", desc: "Service reminders, test drive bookings and dealership updates." },
  { icon: Landmark, name: "Finance", desc: "Account alerts, loan updates and financial product communication." },
  { icon: Store, name: "Retail", desc: "Promotions, loyalty updates and in-store event announcements." },
];

export function IndustriesSection() {
  return (
    <section className="px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] mb-4">
            WhatsApp Broadcasting Across Industries
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            ChatNexGen helps businesses across different sectors manage customer communication on WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {INDUSTRIES.map((ind) => (
            <SpotlightCard key={ind.name} className="p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500 mb-4">
                <ind.icon className="size-5" />
              </span>
              <h3 className="text-sm font-bold text-[var(--m-text-heading)] mb-1.5">{ind.name}</h3>
              <p className="text-xs text-[var(--m-text-tertiary)] leading-relaxed">{ind.desc}</p>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
