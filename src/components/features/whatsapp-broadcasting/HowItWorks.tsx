"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  Repeat,
  ShieldCheck,
  Upload,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StepItem {
  num: string;
  title: string;
  summary: string;
  detail: string;
  badge: string;
  icon: LucideIcon;
}

const STEPS: StepItem[] = [
  {
    num: "01",
    title: "Connect Official API",
    summary: "Link your WhatsApp Business number via Meta Embedded Signup in under 5 minutes.",
    detail:
      "Authorize your Meta Business Account inside ChatNexGen with zero manual webhook wiring. Your number goes live immediately on the official Cloud API.",
    badge: "Setup · ~5 mins",
    icon: Wifi,
  },
  {
    num: "02",
    title: "Import Contacts",
    summary: "Upload CSV/Excel lists or sync opted-in leads directly from CRM & webhooks.",
    detail:
      "Map phone numbers, custom attributes, and opt-in consent automatically. ChatNexGen deduplicates records and validates country codes cleanly.",
    badge: "Contacts · CSV / API",
    icon: Upload,
  },
  {
    num: "03",
    title: "Create Campaign",
    summary: "Pick a Meta-approved template, insert {{variables}}, and attach CTA buttons.",
    detail:
      "Customize rich media headers, dynamic personalization tokens, and Quick Reply or URL buttons with built-in click tracking.",
    badge: "Templates · Meta Approved",
    icon: FileText,
  },
  {
    num: "04",
    title: "Segment Audience",
    summary: "Filter recipients by tags, city, purchase tier, or recent conversation activity.",
    detail:
      "Target VIP buyers, recent inquiries, or city-specific lists so every broadcast feels personal and keeps your quality rating Green.",
    badge: "Targeting · Precision Filters",
    icon: Filter,
  },
  {
    num: "05",
    title: "Schedule or Send",
    summary: "Launch immediately or schedule up to 60 days ahead in your audience's timezone.",
    detail:
      "Queue campaigns for peak open windows across IST, GST, EST, or UTC — or trigger instant delivery with real-time queue monitoring.",
    badge: "Dispatch · 60-Day Planner",
    icon: CalendarClock,
  },
  {
    num: "06",
    title: "Track & Retarget",
    summary: "Monitor Sent, Delivered, Read & Click rates — then retarget unread contacts in 1 click.",
    detail:
      "Analyze live conversion funnels and automatically route customer replies to AI chatbots or agents in your Shared Team Inbox.",
    badge: "Analytics · 1-Click Retarget",
    icon: BarChart3,
  },
];

function StepPreviewPanel({
  stepIdx,
  retargetQueued,
  onToggleRetarget,
}: {
  stepIdx: number;
  retargetQueued: boolean;
  onToggleRetarget: () => void;
}) {
  if (stepIdx === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-emerald-600/30 bg-emerald-500/8 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-emerald-700 text-[#ffffff]">
              <Wifi className="size-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-[var(--m-text-heading)]">
                WhatsApp Business Cloud API
              </p>
              <p className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="size-3.5" />
                Connected · +91 98200 •••••
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[var(--m-bg-secondary)] border border-[var(--m-border-primary)] px-3 py-1 text-[11px] font-bold text-emerald-700">
            Green Quality
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5">
            <p className="text-[10px] font-bold uppercase text-slate-600">WABA Status</p>
            <p className="mt-1 font-extrabold text-[var(--m-text-heading)]">Verified & Active</p>
          </div>
          <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5">
            <p className="text-[10px] font-bold uppercase text-slate-600">API Markup</p>
            <p className="mt-1 font-extrabold text-emerald-700">0% Meta Fee Markup</p>
          </div>
        </div>
      </div>
    );
  }

  if (stepIdx === 1) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] px-4 py-3">
          <span className="text-xs font-bold text-[var(--m-text-heading)]">
            q2_opted_in_customers.csv
          </span>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
            3,840 Valid · 0 Duplicates
          </span>
        </div>
        <div className="overflow-hidden rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]">
          <div className="grid grid-cols-3 gap-2 border-b border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-4 py-2 text-[10px] font-bold uppercase text-slate-600">
            <span>Name</span>
            <span>WhatsApp</span>
            <span>Segment Tag</span>
          </div>
          {[
            ["Priya Nair", "+91 98765 ••••0", "VIP Buyer"],
            ["Arjun Kapoor", "+91 87654 ••••9", "Repeat"],
            ["Sneha Kulkarni", "+91 76543 ••••8", "Opted In"],
          ].map(([name, phone, tag]) => (
            <div
              key={name}
              className="grid grid-cols-3 items-center gap-2 border-b border-[var(--m-border-primary)]/50 px-4 py-2.5 text-xs last:border-0"
            >
              <span className="font-bold text-[var(--m-text-heading)]">{name}</span>
              <span className="text-slate-600 tabular-nums">{phone}</span>
              <span className="w-fit rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                {tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stepIdx === 2) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[var(--m-text-heading)]">
            Template: festive_early_access
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
            <ShieldCheck className="size-3" />
            Meta Approved
          </span>
        </div>
        <div className="rounded-xl bg-[#EFEAE2] p-3.5">
          <div className="rounded-xl rounded-tl-none bg-[#ffffff] p-3.5 shadow-xs space-y-2">
            <p className="text-xs font-extrabold text-[#0f172a]">VIP Early Access Live</p>
            <p className="text-xs text-[#334155] leading-relaxed">
              Hi <span className="rounded bg-emerald-500/15 px-1 font-bold text-emerald-700">{"{{first_name}}"}</span>,
              get 25% off your next order with code{" "}
              <span className="rounded bg-teal-500/15 px-1 font-bold text-teal-700">VIP25</span>.
            </p>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <span className="rounded-lg border border-emerald-600/30 bg-emerald-500/10 py-1.5 text-center text-[11px] font-bold text-emerald-700">
                Shop Now
              </span>
              <span className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center text-[11px] font-bold text-slate-700">
                View Catalog
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stepIdx === 3) {
    return (
      <div className="space-y-3.5">
        <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2.5">
            Active Audience Rules
          </p>
          <div className="flex flex-wrap gap-2">
            {["Tag = VIP", "City = Mumbai / Pune", "Opt-in = Verified", "Last Order < 60d"].map(
              (rule) => (
                <span
                  key={rule}
                  className="rounded-full border border-emerald-600/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700"
                >
                  {rule}
                </span>
              )
            )}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-emerald-600/25 bg-emerald-500/8 p-4">
          <div>
            <p className="text-xs font-bold text-[var(--m-text-heading)]">Target Reach</p>
            <p className="text-[11px] text-slate-600">
              Estimated cost: $0 markup · Green quality protected
            </p>
          </div>
          <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">1,940</span>
        </div>
      </div>
    );
  }

  if (stepIdx === 4) {
    return (
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5">
            <p className="text-[10px] font-bold uppercase text-slate-600">Scheduled Date</p>
            <p className="mt-1 text-sm font-extrabold text-[var(--m-text-heading)]">24 Jun 2026</p>
          </div>
          <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5">
            <p className="text-[10px] font-bold uppercase text-slate-600">Send Window</p>
            <p className="mt-1 text-sm font-extrabold text-[var(--m-text-heading)]">10:30 AM IST</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-4">
          <div>
            <p className="text-xs font-extrabold text-[var(--m-text-heading)]">
              Queue Armed & Verified
            </p>
            <p className="text-[11px] text-[var(--m-text-secondary)]">
              1,940 personalized messages ready for auto-dispatch
            </p>
          </div>
          <span className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-[#ffffff]">
            Scheduled ✓
          </span>
        </div>
      </div>
    );
  }

  // step 5 (index 5 = step 06)
  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: "Sent", val: "1,940", tone: "text-[var(--m-text-heading)]" },
          { label: "Delivered", val: "1,909", tone: "text-emerald-700" },
          { label: "Read", val: "1,412", tone: "text-teal-700" },
          { label: "Clicked", val: "618", tone: "text-sky-700" },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3"
          >
            <p className={cn("text-base font-extrabold tabular-nums", m.tone)}>{m.val}</p>
            <p className="text-[10px] font-semibold text-slate-600">{m.label}</p>
          </div>
        ))}
      </div>
      <div className="space-y-2 rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[var(--m-text-heading)]">
            <Repeat className="size-4 text-emerald-700" />
            497 delivered but unread
          </span>
          <button
            type="button"
            aria-pressed={retargetQueued}
            onClick={onToggleRetarget}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-[#ffffff] transition-colors hover:bg-emerald-800"
          >
            {retargetQueued ? "Retarget Draft Queued (497) ✓" : "Retarget Unread in 1 Click"}
          </button>
        </div>
        {retargetQueued && (
          <p aria-live="polite" className="text-[11px] font-semibold text-emerald-800">
            Follow-up draft queued for 497 unread recipients — click again to reset preview.
          </p>
        )}
      </div>
    </div>
  );
}

export function HowItWorks() {
  const reduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [retargetQueued, setRetargetQueued] = useState(false);
  const currentStep = STEPS[activeIdx];

  return (
    <section
      id="how-it-works"
      className="relative overflow-x-clip bg-[var(--m-bg-secondary)]/40 border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            6-Step Broadcast Workflow
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            How WhatsApp Broadcasting Works
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            Go from Meta API signup to high-converting broadcasts and automated retargeting in six
            guided steps.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-8 lg:items-stretch">
          {/* Left: Clickable 6-step cards */}
          <div
            role="tablist"
            aria-label="WhatsApp broadcasting steps"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 h-full"
          >
            {STEPS.map((step, idx) => {
              const active = idx === activeIdx;
              const Icon = step.icon;
              return (
                <button
                  key={step.num}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all h-full",
                    active
                      ? "border-emerald-500 bg-[var(--m-bg-secondary)] shadow-[0_12px_32px_rgba(0,201,117,0.12)]"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)]/70 hover:border-emerald-500/40 hover:bg-[var(--m-bg-secondary)]"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold",
                          active
                            ? "bg-emerald-700 text-[#ffffff]"
                            : "bg-emerald-500/10 text-emerald-700"
                        )}
                      >
                        Step {step.num}
                      </span>
                      <Icon
                        className={cn(
                          "size-4 transition-colors",
                          active ? "text-emerald-700" : "text-slate-600"
                        )}
                      />
                    </div>
                    <h3 className="text-sm font-extrabold text-[var(--m-text-heading)]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--m-text-tertiary)]">
                      {step.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Animated Live Step Preview + Prev/Next Controls */}
          <div
            role="tabpanel"
            aria-label={currentStep.title}
            className="flex h-full flex-col justify-between rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 sm:p-7 shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.num}
                initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduced ? 0 : -6 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
                className="flex flex-1 flex-col justify-between gap-5"
              >
                <div className="border-b border-[var(--m-border-primary)] pb-4 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-emerald-500/12 border border-emerald-600/25 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Step {currentStep.num} of 06 · {currentStep.badge}
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl font-extrabold text-[var(--m-text-heading)]">
                    {currentStep.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[var(--m-text-tertiary)]">
                    {currentStep.detail}
                  </p>
                </div>

                <div className="flex-1 flex flex-col justify-center">
                  <StepPreviewPanel
                    stepIdx={activeIdx}
                    retargetQueued={retargetQueued}
                    onToggleRetarget={() => setRetargetQueued((v) => !v)}
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Previous / Next Step Controls */}
            <div className="mt-6 flex items-center justify-between border-t border-[var(--m-border-primary)] pt-4">
              <button
                type="button"
                onClick={() => setActiveIdx((i) => (i === 0 ? STEPS.length - 1 : i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] px-4 py-2 text-xs font-bold text-[var(--m-text-heading)] hover:border-emerald-600/50 hover:text-emerald-700 transition-colors"
              >
                <ChevronLeft className="size-4" />
                Previous Step
              </button>

              <div className="flex items-center gap-1.5" aria-hidden="true">
                {STEPS.map((s, idx) => (
                  <span
                    key={s.num}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      idx === activeIdx ? "w-5 bg-[#00C975]" : "w-1.5 bg-[var(--m-border-secondary)]"
                    )}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setActiveIdx((i) => (i + 1) % STEPS.length)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-[#ffffff] shadow-xs hover:bg-emerald-800 transition-colors"
              >
                Next Step
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
