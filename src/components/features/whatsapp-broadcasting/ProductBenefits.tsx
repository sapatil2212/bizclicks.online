import {
  CheckCircle2,
  HeartHandshake,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

interface Benefit {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const BENEFITS: Benefit[] = [
  {
    icon: Settings2,
    title: "Live in Under 30 Minutes",
    desc: "Connect via Meta Embedded Signup, import your CSV contacts, and send your first approved template without developer setup.",
  },
  {
    icon: Users,
    title: "Shared Team Collaboration",
    desc: "Every reply to a broadcast lands in your Shared Team Inbox with agent assignments, tags, and CRM deal updates.",
  },
  {
    icon: ShieldCheck,
    title: "Official Meta Cloud API",
    desc: "Built 100% on the official WhatsApp Business Platform with 0% markup on Meta fees and built-in quality monitoring.",
  },
  {
    icon: TrendingUp,
    title: "Scale From 250 to Unlimited",
    desc: "Automated tier progression, smart retargeting for unread recipients, and AI follow-ups turn broadcasts into predictable revenue.",
  },
];

interface RoleOutcome {
  role: string;
  workflow: string;
  icon: LucideIcon;
  headline: string;
  summary: string;
  highlights: string[];
}

const ROLE_OUTCOMES: RoleOutcome[] = [
  {
    role: "Growth & Lifecycle Marketer",
    workflow: "Flash Sales & Smart Retargeting",
    icon: Sparkles,
    headline: "Higher campaign engagement without email spam-folder drop-off",
    summary:
      "Segment repeat buyers by tag and purchase recency, send rich carousel offers, and automatically retarget contacts who haven't opened after 24 hours.",
    highlights: ["1-click unread retargeting", "Tracked CTA click funnels"],
  },
  {
    role: "Clinic & Service Coordinator",
    workflow: "Appointment Reminders & Confirmations",
    icon: HeartHandshake,
    headline: "Fewer no-shows with automated 2-tap slot confirmations",
    summary:
      "Schedule utility reminders 24 hours ahead using {{first_name}} and {{slot_time}}, letting patients confirm or reschedule directly in chat.",
    highlights: ["60-day timezone scheduler", "Instant inbox handoff"],
  },
  {
    role: "D2C Operations Lead",
    workflow: "Order Alerts & Catalog Broadcasts",
    icon: ShoppingBag,
    headline: "Faster repeat orders from COD confirmations and restock drops",
    summary:
      "Trigger back-in-stock alerts and dispatch updates via webhooks, then let ChatNexGen AI answer sizing and delivery questions 24/7.",
    highlights: ["0% Meta conversation markup", "AI + CRM pipeline sync"],
  },
];

export function ProductBenefits() {
  return (
    <section className="relative overflow-x-clip bg-[var(--m-bg-primary)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24">
      <div className="max-w-[1360px] mx-auto space-y-16">
        {/* Top 4-pillar Product Benefits */}
        <div>
          <div className="max-w-2xl mx-auto text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
              Built for Modern Teams
            </p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
              Built to Make Business Communication Simpler
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
              ChatNexGen removes the operational friction of running compliant WhatsApp broadcasts
              — from first contact import to automated two-way follow-ups.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-6 space-y-4 shadow-xs"
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-emerald-500/12 text-emerald-700">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--m-text-heading)] mb-1.5">
                      {b.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {b.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Role-Based Outcome Cards */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                Real Team Workflows
              </p>
              <h3 className="mt-1.5 text-xl sm:text-2xl font-extrabold text-[var(--m-text-heading)]">
                How Teams Put ChatNexGen Broadcasting to Work
              </h3>
            </div>
            <p className="text-xs text-slate-600 max-w-md">
              Built around the everyday workflows of marketing, operations, and customer care teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ROLE_OUTCOMES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.role}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-6 shadow-xs"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 text-[11px] font-bold text-emerald-700">
                        {item.role}
                      </span>
                      <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/10 text-emerald-700">
                        <Icon className="size-4" />
                      </span>
                    </div>

                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {item.workflow}
                    </p>

                    <h4 className="text-base font-extrabold leading-snug text-[var(--m-text-heading)]">
                      {item.headline}
                    </h4>

                    <p className="text-xs leading-relaxed text-slate-600">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-[var(--m-border-primary)] pt-3.5 flex flex-wrap gap-2">
                    {item.highlights.map((h) => (
                      <span
                        key={h}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--m-text-secondary)]"
                      >
                        <CheckCircle2 className="size-3.5 text-emerald-500" />
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
