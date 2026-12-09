import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Bot,
  CalendarCheck,
  Inbox,
  KanbanSquare,
  Megaphone,
  PlugZap,
  Workflow,
  type LucideIcon,
} from "lucide-react";

interface EcosystemCard {
  icon: LucideIcon;
  title: string;
  tag: string;
  desc: string;
  href: string;
}

const PLATFORM_FEATURES: EcosystemCard[] = [
  {
    icon: Megaphone,
    title: "Bulk Broadcasting",
    tag: "Campaigns",
    desc: "Launch personalized promotions, product drops, and alerts to opted-in lists with smart retargeting.",
    href: "/whatsapp-broadcast",
  },
  {
    icon: Inbox,
    title: "Shared Team Inbox",
    tag: "Collaboration",
    desc: "Route every broadcast reply into one multi-agent inbox with assignments, labels, and internal notes.",
    href: "/shared-team-inbox",
  },
  {
    icon: Bot,
    title: "AI WhatsApp Agents",
    tag: "24/7 AI",
    desc: "Answer FAQs, qualify broadcast leads, and book slots automatically using your knowledge base.",
    href: "/ai-automation",
  },
  {
    icon: Workflow,
    title: "No-Code Flow Builder",
    tag: "Automation",
    desc: "Trigger multi-step follow-ups, drip sequences, and abandoned-cart nudges from button taps.",
    href: "/ai-automation",
  },
  {
    icon: KanbanSquare,
    title: "Visual WhatsApp CRM",
    tag: "Pipelines",
    desc: "Track leads from first broadcast click to closed deal inside customizable Kanban sales stages.",
    href: "/crm",
  },
  {
    icon: CalendarCheck,
    title: "Appointment Automation",
    tag: "Scheduling",
    desc: "Automate booking confirmations, reminders, and rescheduling directly inside WhatsApp chats.",
    href: "/ai-automation",
  },
  {
    icon: BarChart3,
    title: "Campaign Analytics",
    tag: "Insights",
    desc: "Measure delivery, read rate, link clicks, agent response speed, and campaign conversion ROI.",
    href: "/analytics",
  },
  {
    icon: PlugZap,
    title: "Webhooks & Integrations",
    tag: "Ecosystem",
    desc: "Connect Shopify, WooCommerce, Google Sheets, Razorpay, and custom APIs in minutes.",
    href: "/integrations",
  },
];

export function PlatformFeatures() {
  return (
    <section className="relative overflow-x-clip bg-[var(--m-bg-primary)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            Unified WhatsApp Suite
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            Everything You Need for WhatsApp Engagement
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            Broadcasting is only half the journey. ChatNexGen connects campaigns directly to AI
            workflows, CRM pipelines, and your shared team inbox.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLATFORM_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.title}
                href={f.href}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-[0_14px_34px_rgba(0,201,117,0.10)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/12 text-emerald-700 transition-transform duration-300 group-hover:scale-105">
                      <Icon className="size-5" />
                    </span>
                    <span className="rounded-full border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {f.tag}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--m-text-heading)] group-hover:text-emerald-700 transition-colors">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {f.desc}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  Explore feature
                  <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
