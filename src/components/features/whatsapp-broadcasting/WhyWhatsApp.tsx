import { MessageSquare, UserCheck, Zap, BarChart2 } from "lucide-react";
import { SpotlightCard } from "@/components/marketing/spotlight-card";

const BENEFITS = [
  {
    icon: MessageSquare,
    title: "Direct Communication",
    desc: "Reach customers through their preferred messaging channel.",
  },
  {
    icon: UserCheck,
    title: "Personalized Engagement",
    desc: "Send relevant messages based on customer information.",
  },
  {
    icon: Zap,
    title: "Faster Responses",
    desc: "Keep customer conversations moving with instant message delivery.",
  },
  {
    icon: BarChart2,
    title: "Campaign Insights",
    desc: "Understand delivery and engagement performance from your dashboard.",
  },
];

export function WhyWhatsApp() {
  return (
    <section className="px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mb-12">
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] mb-4">
            Why Businesses Choose WhatsApp for Customer Communication
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            Customers expect fast, convenient and personalized communication. WhatsApp gives businesses a familiar channel to share updates, respond to queries and build stronger customer relationships.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {BENEFITS.map((b) => (
            <SpotlightCard key={b.title} className="p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500 mb-4">
                <b.icon className="size-5" />
              </span>
              <h3 className="text-sm font-bold text-[var(--m-text-heading)] mb-1.5">{b.title}</h3>
              <p className="text-xs text-[var(--m-text-tertiary)] leading-relaxed">{b.desc}</p>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
