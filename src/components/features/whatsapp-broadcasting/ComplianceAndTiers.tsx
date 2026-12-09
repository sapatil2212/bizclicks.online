"use client";

import { useState } from "react";
import {
  Activity,
  Ban,
  CheckCircle2,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MessagingTier {
  id: string;
  tierLabel: string;
  dailyLimit: string;
  shortLimit: string;
  qualityStatus: string;
  verification: string;
  upgradeRule: string;
  recommendedFor: string;
}

const TIERS: MessagingTier[] = [
  {
    id: "tier-0",
    tierLabel: "Starter Tier",
    dailyLimit: "250 unique customers / 24h",
    shortLimit: "250 / day",
    qualityStatus: "Green · Connected",
    verification: "Instant Embedded Signup",
    upgradeRule:
      "Available immediately after connecting your phone number via Meta Embedded Signup — start testing broadcasts right away.",
    recommendedFor: "Onboarding, test campaigns, and early opt-in lists.",
  },
  {
    id: "tier-1",
    tierLabel: "Tier 1",
    dailyLimit: "2,000 unique customers / 24h",
    shortLimit: "2,000 / day",
    qualityStatus: "Green · High Quality",
    verification: "Meta Business Verified",
    upgradeRule:
      "Unlocked automatically once your business completes Meta Business Verification and maintains Green or Medium quality.",
    recommendedFor: "Growing clinics, local retail, and boutique D2C brands.",
  },
  {
    id: "tier-2",
    tierLabel: "Tier 2",
    dailyLimit: "10,000 unique customers / 24h",
    shortLimit: "10,000 / day",
    qualityStatus: "Green · High Quality",
    verification: "Meta Business Verified",
    upgradeRule:
      "Auto-upgrades within 24 hours when you message at least 50% of your Tier 1 limit over a rolling 7-day period with Green quality.",
    recommendedFor: "Regional e-commerce drops, coaching institutes, and auto dealers.",
  },
  {
    id: "tier-3",
    tierLabel: "Tier 3",
    dailyLimit: "100,000 unique customers / 24h",
    shortLimit: "100,000 / day",
    qualityStatus: "Green · High Quality",
    verification: "Meta Business Verified",
    upgradeRule:
      "Auto-upgrades when you consistently engage 5,000+ unique users over 7 days with low block/spam signals.",
    recommendedFor: "High-volume D2C festivals, fintech alerts, and national campaigns.",
  },
  {
    id: "tier-4",
    tierLabel: "Tier 4",
    dailyLimit: "Unlimited unique customers / 24h",
    shortLimit: "Unlimited",
    qualityStatus: "Green · Enterprise",
    verification: "Meta Business Verified",
    upgradeRule:
      "Meta's highest broadcasting tier — unlocked automatically after reaching 50%+ of Tier 3 volume with sustained Green quality.",
    recommendedFor: "Enterprise brands running nationwide flash sales and critical alerts.",
  },
];

const ANTI_BAN_PILLARS = [
  {
    icon: UserCheck,
    title: "Explicit Opt-in Enforcement",
    desc: "Only broadcast to contacts who opted in via website forms, checkout, or Click-to-WhatsApp ads.",
  },
  {
    icon: FileCheck2,
    title: "Meta-Approved Templates",
    desc: "Every promotional and utility campaign runs through Meta-reviewed templates before launch.",
  },
  {
    icon: Activity,
    title: "Live Quality Monitoring",
    desc: "Track your phone number's Green/Yellow/Red quality rating inside ChatNexGen in real time.",
  },
  {
    icon: Ban,
    title: "Instant STOP Opt-Out",
    desc: "Automatic unsubscribe handling respects 'STOP' replies immediately to protect your sender score.",
  },
] as const;

export function ComplianceAndTiers() {
  const [activeTierIdx, setActiveTierIdx] = useState<number>(1);
  const currentTier = TIERS[activeTierIdx];

  return (
    <section
      id="safe-broadcasting"
      className="relative overflow-x-clip bg-[var(--m-bg-mint)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto space-y-12">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-500">
            <ShieldCheck className="size-3.5" />
            Anti-Ban Architecture & Meta Tier Scaling
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            How to Send WhatsApp Broadcasts Without Getting Your Number Blocked
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            Grey-area Chrome extensions and unofficial bulk senders get numbers banned overnight.
            ChatNexGen runs strictly on the official Meta Cloud API and helps you scale smoothly
            from 250/day to Unlimited.
          </p>
        </div>

        {/* Interactive Messaging Tier Progression Explorer */}
        <div className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--m-border-primary)] pb-5">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[var(--m-text-heading)]">
                Interactive WhatsApp Messaging Tier Explorer
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[var(--m-text-tertiary)]">
                Click any tier step to inspect daily unique recipient limits and Meta auto-upgrade
                criteria.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-500">
              <span className="size-2 rounded-full bg-emerald-500" />
              Quality Rating: Green
            </span>
          </div>

          {/* Clickable 5-step Tier Stepper */}
          <div
            role="tablist"
            aria-label="WhatsApp messaging tiers"
            className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-2.5"
          >
            {TIERS.map((tier, idx) => {
              const active = idx === activeTierIdx;
              const unlocked = idx <= activeTierIdx;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTierIdx(idx)}
                  className={cn(
                    "relative rounded-xl border p-3.5 text-left transition-all",
                    active
                      ? "border-[#00C975] bg-[#00C975] text-[#ffffff] shadow-md hover:bg-[#00B368]"
                      : unlocked
                      ? "border-emerald-500/35 bg-emerald-500/8 text-[var(--m-text-heading)] hover:border-emerald-500"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-secondary)] hover:border-emerald-600/40"
                  )}
                >
                  <p
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-wider",
                      active ? "text-[#ecfdf5]" : "text-slate-600"
                    )}
                  >
                    {tier.tierLabel}
                  </p>
                  <p className="mt-1 text-sm sm:text-lg font-extrabold tabular-nums whitespace-nowrap">
                    {tier.shortLimit}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Tier Details */}
          <div
            role="tabpanel"
            className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-5"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Daily Unique Customers
              </p>
              <p className="mt-1 text-lg font-extrabold text-emerald-500 tabular-nums">
                {currentTier.dailyLimit}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {currentTier.verification} · {currentTier.qualityStatus}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                How to Unlock / Upgrade
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--m-text-secondary)]">
                {currentTier.upgradeRule}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Best Suited For
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--m-text-secondary)]">
                {currentTier.recommendedFor}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                <TrendingUp className="size-3.5" />
                Zero manual review needed for auto-tier upgrades
              </span>
            </div>
          </div>
        </div>

        {/* Side-by-side Safety Comparison + 4 Anti-Ban Pillars */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Official Meta Cloud API vs Unofficial Bulk Senders */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Official Card */}
            <div className="rounded-2xl border-2 border-emerald-500/40 bg-[var(--m-bg-secondary)] p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--m-text-heading)]">
                  <ShieldCheck className="size-5 text-emerald-500" />
                  Official Meta Cloud API
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                  ChatNexGen
                </span>
              </div>
              <ul className="space-y-2.5 text-xs text-[var(--m-text-secondary)]">
                {[
                  "Zero number-ban risk with Meta-approved templates",
                  "Verified Business profile & Green Tick eligibility",
                  "High-throughput delivery up to Unlimited/day",
                  "Interactive Quick Replies, Carousels & Click Tracking",
                  "0% markup on official Meta conversation rates",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Unofficial Card */}
            <div className="rounded-2xl border border-rose-500/25 bg-[var(--m-bg-secondary)] p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--m-text-heading)]">
                  <ShieldAlert className="size-5 text-rose-500" />
                  Unofficial Bulk Senders
                </span>
                <span className="rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[10px] font-bold text-rose-600">
                  High Risk
                </span>
              </div>
              <ul className="space-y-2.5 text-xs text-[var(--m-text-tertiary)]">
                {[
                  "Browser automation & scraping trigger permanent bans",
                  "No Meta template approval or quality score visibility",
                  "No interactive CTA buttons, carousels, or click analytics",
                  "Phone must stay online and tethered to a desktop browser",
                  "Loses customer chat history if the SIM/account is flagged",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <XCircle className="mt-0.5 size-4 shrink-0 text-rose-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4 Anti-Ban Pillars */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {ANTI_BAN_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-4 flex flex-col justify-between"
                >
                  <div>
                    <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500 mb-3">
                      <Icon className="size-4" />
                    </span>
                    <h4 className="text-xs font-extrabold text-[var(--m-text-heading)]">
                      {pillar.title}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {pillar.desc}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                    Built-in safeguard
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
