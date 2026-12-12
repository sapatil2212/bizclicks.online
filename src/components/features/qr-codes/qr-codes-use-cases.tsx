import { CalendarCheck, Dumbbell, ShoppingBag, Stethoscope, Utensils, Scissors } from "lucide-react";
import { GUTTER } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";

const USE_CASES = [
  {
    icon: Stethoscope,
    title: "Clinics and hospitals",
    text: "Booking QR on the reception desk. Patients scan, pick a doctor and get their confirmation on WhatsApp — no queue at the counter.",
  },
  {
    icon: Dumbbell,
    title: "Gyms and fitness studios",
    text: "Class booking QR on the entrance door and the front desk. Members scan to book a session without calling.",
  },
  {
    icon: Utensils,
    title: "Restaurants and cafés",
    text: "Review QR on the bill folder. Happy diners scan right at the table while the experience is still fresh.",
  },
  {
    icon: ShoppingBag,
    title: "Retail stores",
    text: "Social QR at the checkout. One scan puts your Instagram, WhatsApp catalogue and loyalty page in the customer's hand.",
  },
  {
    icon: Scissors,
    title: "Salons and spas",
    text: "Booking QR on visiting cards and mirrors. Clients book their next appointment before they leave the chair.",
  },
  {
    icon: CalendarCheck,
    title: "Events and pop-ups",
    text: "Review QR on name badges and lanyards. Attendees leave feedback while they are still at the venue.",
  },
];

export function QrCodesUseCases() {
  return (
    <section className={cn("bg-white py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto max-w-[1120px]">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-3xl">
          Works for every business
        </h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((u) => (
            <li
              key={u.title}
              className="flex gap-4 rounded-2xl border border-[var(--m-border-primary)] bg-white p-5 transition-shadow hover:shadow-md"
            >
              <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                <u.icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--m-text-heading)]">{u.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{u.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
