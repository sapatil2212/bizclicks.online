import Link from "next/link";
import { Inbox, Bot, Workflow, KanbanSquare, Megaphone, Users, CalendarCheck, Sparkles, type LucideIcon } from "lucide-react";

type FeatureCard = {
  icon: LucideIcon;
  title: string;
  desc: string;
  href: string;
};

const PLATFORM_FEATURES: FeatureCard[] = [
  { icon: Inbox, title: "Shared Inbox", desc: "Manage all customer conversations in one team inbox. Assign, reply and collaborate.", href: "/shared-team-inbox" },
  { icon: Bot, title: "Chatbots", desc: "Build automated conversation flows to handle FAQs and qualify leads 24/7.", href: "/ai-automation" },
  { icon: Workflow, title: "Automation", desc: "Automate follow-ups, reminders and triggered messages based on customer actions.", href: "/ai-automation" },
  { icon: KanbanSquare, title: "CRM", desc: "Track leads and deals in a visual pipeline. Keep your sales process organized.", href: "/crm" },
  { icon: Megaphone, title: "Campaign Management", desc: "Plan, create, send and track WhatsApp broadcast campaigns from one dashboard.", href: "/whatsapp-broadcast" },
  { icon: Users, title: "Lead Management", desc: "Capture and manage leads from WhatsApp, forms and Click-to-WhatsApp ads.", href: "/crm" },
  { icon: CalendarCheck, title: "Appointment Automation", desc: "Automate appointment booking, confirmations and reminders via WhatsApp.", href: "/ai-automation" },
  { icon: Sparkles, title: "AI Assistance", desc: "Let AI handle routine queries using your knowledge base. Human agents take over when needed.", href: "/ai-automation" },
];

export function PlatformFeatures() {
  return (
    <section className="relative overflow-x-hidden bg-[var(--m-bg-secondary)]/30 border-y border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-14">
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] mb-4">
            One Platform. Complete WhatsApp Communication.
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            ChatNexGen brings together every tool your business needs to communicate, automate and grow on WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLATFORM_FEATURES.map((f) => (
            <Link
              key={f.title}
              href={f.href}
              className="group rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-5 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-lg hover:-translate-y-1"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500 mb-4 transition-transform duration-300 group-hover:scale-110">
                <f.icon className="size-5" />
              </span>
              <h3 className="text-sm font-bold text-[var(--m-text-heading)] mb-1.5">{f.title}</h3>
              <p className="text-xs text-[var(--m-text-tertiary)] leading-relaxed">{f.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
