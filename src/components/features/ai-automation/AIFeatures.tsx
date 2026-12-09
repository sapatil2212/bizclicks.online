"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  CalendarClock,
  Database,
  Filter,
  Globe,
  Megaphone,
  MessageCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Inline Mockup Components ───────────────────────────────────────────────

function AutoRepliesMockup() {
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-500 uppercase tracking-wide">
          AI Auto-Responder
        </span>
      </div>
      <div className="flex justify-end">
        <div className="rounded-xl rounded-tr-none bg-[#DCF8C6] p-3 max-w-[75%] shadow-xs">
          <p className="text-xs text-[#111]">What are your pricing plans?</p>
          <p className="text-[9px] text-slate-500 mt-1 text-right">10:14 AM</p>
        </div>
      </div>
      <div className="flex justify-start">
        <div className="rounded-xl rounded-tl-none bg-white border border-slate-100 p-3 max-w-[80%] shadow-xs">
          <p className="text-[9px] font-bold text-emerald-500 mb-1 uppercase tracking-wide">AI Agent</p>
          <p className="text-xs text-[#111]">Our plans start at $29/month. Click here to view all plans →</p>
          <p className="text-[9px] text-slate-500 mt-1">10:14 AM</p>
        </div>
      </div>
      <div className="rounded-lg bg-emerald-500/8 border border-emerald-500/20 px-3 py-2 text-center">
        <p className="text-[10px] font-bold text-emerald-500">Response in &lt; 3 seconds · No human required</p>
      </div>
    </div>
  );
}

function LeadQualificationMockup() {
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-extrabold text-[var(--m-text-heading)]">Lead Score Card</p>
        <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-600">Live Score</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-blue-500 text-xs font-extrabold text-white shrink-0">
          RS
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-[var(--m-text-heading)]">Ravi Sharma</p>
          <p className="text-[10px] text-slate-500">Enterprise · 50K msgs/mo</p>
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Lead Score</span>
          <span className="text-sm font-extrabold text-emerald-500">82 / 100</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full w-[82%] rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {["High Intent", "Enterprise"].map((tag) => (
          <span key={tag} className="rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
            {tag}
          </span>
        ))}
        <span className="ml-auto rounded-full bg-blue-500/10 border border-blue-500/25 px-2 py-0.5 text-[10px] font-bold text-blue-600">
          Routed to Sales
        </span>
      </div>
    </div>
  );
}

function AppointmentBookingMockup() {
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="grid size-9 place-items-center rounded-xl bg-teal-500/10 text-teal-600">
          <CalendarClock className="size-4" />
        </div>
        <div>
          <p className="text-xs font-extrabold text-[var(--m-text-heading)]">Appointment Confirmed</p>
          <p className="text-[10px] text-slate-500">via WhatsApp AI</p>
        </div>
      </div>
      <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Date & Time</span>
          <span className="text-xs font-bold text-emerald-500">May 28 · 2:00 PM</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Provider</span>
          <span className="text-xs font-bold text-[var(--m-text-heading)]">Dr. Sharma</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Status</span>
          <span className="text-xs font-bold text-emerald-500">Confirmed ✓</span>
        </div>
      </div>
      <div className="rounded-lg bg-[var(--m-bg-secondary)] border border-[var(--m-border-primary)] px-3 py-2 text-center">
        <p className="text-[10px] text-slate-600">Confirmation sent to WhatsApp</p>
      </div>
    </div>
  );
}

function SmartHandoffMockup() {
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-extrabold text-[var(--m-text-heading)]">Escalation Flow</p>
        <span className="rounded-full bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-600">Live</span>
      </div>
      <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1">AI Confidence</p>
        <div className="flex items-center gap-2">
          <div className="h-2 flex-1 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full w-[34%] rounded-full bg-gradient-to-r from-rose-400 to-amber-400" />
          </div>
          <span className="text-xs font-extrabold text-rose-500">34%</span>
        </div>
        <p className="mt-1.5 text-[10px] font-bold text-rose-500">→ Escalating to human agent</p>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-xs font-extrabold text-white">
          SA
        </div>
        <div>
          <p className="text-xs font-bold text-[var(--m-text-heading)]">Agent Sarah assigned</p>
          <p className="text-[10px] text-slate-500">Full chat history transferred</p>
        </div>
      </div>
    </div>
  );
}

function MultilingualMockup() {
  const examples = [
    { flag: "🇬🇧", user: "What's your return policy?", ai: "Returns accepted within 30 days." },
    { flag: "🇮🇳", user: "वापसी नीति क्या है?", ai: "30 दिनों के भीतर वापसी स्वीकार की जाती है।" },
    { flag: "🇸🇦", user: "ما هي سياسة الإرجاع؟", ai: "يُقبل الإرجاع خلال 30 يومًا." },
  ];
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <Globe className="size-4 text-emerald-500" />
        <p className="text-xs font-extrabold text-[var(--m-text-heading)]">Auto Language Detection · 50+ Languages</p>
      </div>
      {examples.map((ex) => (
        <div key={ex.flag} className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-2.5 space-y-1.5">
          <div className="flex justify-end">
            <div className="rounded-xl rounded-tr-none bg-[#DCF8C6] px-2.5 py-1.5 max-w-[80%] shadow-xs">
              <p className="text-[10px] text-[#111]">{ex.flag} {ex.user}</p>
            </div>
          </div>
          <div className="flex justify-start">
            <div className="rounded-xl rounded-tl-none bg-white border border-slate-100 px-2.5 py-1.5 max-w-[80%] shadow-xs">
              <p className="text-[9px] font-bold text-emerald-500 mb-0.5">AI Agent</p>
              <p className="text-[10px] text-[#111]">{ex.ai}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CRMSyncMockup() {
  const entries = [
    { label: "Contact created", value: "Ravi Sharma", time: "10:14", color: "text-sky-600" },
    { label: "Deal stage", value: "Qualified", time: "10:14", color: "text-emerald-500" },
    { label: "Note added", value: "Interested in Enterprise", time: "10:15", color: "text-amber-600" },
  ];
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <Database className="size-4 text-emerald-500" />
        <p className="text-xs font-extrabold text-[var(--m-text-heading)]">CRM Auto-Update Log</p>
        <span className="ml-auto rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-500">Live</span>
      </div>
      {entries.map((e) => (
        <div
          key={e.label}
          className="flex items-center justify-between rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-3 py-2"
        >
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wide text-slate-500">{e.label}</p>
            <p className={cn("text-xs font-bold", e.color)}>{e.value}</p>
          </div>
          <span className="text-[9px] text-slate-400">{e.time} AM</span>
        </div>
      ))}
    </div>
  );
}

function CampaignFollowupMockup() {
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Megaphone className="size-4 text-emerald-500" />
        <p className="text-xs font-extrabold text-[var(--m-text-heading)]">Campaign AI Stats</p>
      </div>
      <div className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-3">
        <p className="text-[10px] font-bold text-slate-600 mb-1">Summer Sale Broadcast</p>
        {[
          { label: "Replies received", value: "1,240", color: "text-sky-600" },
          { label: "AI handled", value: "847 (68%)", color: "text-emerald-500" },
          { label: "Conversions", value: "134", color: "text-amber-600" },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between py-1 border-b border-[var(--m-border-primary)] last:border-0">
            <span className="text-[10px] text-slate-500">{row.label}</span>
            <span className={cn("text-xs font-extrabold", row.color)}>{row.value}</span>
          </div>
        ))}
      </div>
      <div className="rounded-lg bg-emerald-500/8 border border-emerald-500/20 px-3 py-2 text-center">
        <p className="text-[10px] font-bold text-emerald-500">Broadcast replies → live AI conversations → sales</p>
      </div>
    </div>
  );
}

function AIAnalyticsMockup() {
  const sentiments = [
    { label: "Positive", value: 71, color: "bg-emerald-500" },
    { label: "Negative", value: 12, color: "bg-rose-400" },
    { label: "Neutral", value: 17, color: "bg-slate-400" },
  ];
  const topics = ["Pricing", "Delivery", "Returns"];
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-4 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 className="size-4 text-emerald-500" />
        <p className="text-xs font-extrabold text-[var(--m-text-heading)]">Sentiment Analysis</p>
      </div>
      <div className="space-y-2">
        {sentiments.map((s) => (
          <div key={s.label}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold text-slate-600">{s.label}</span>
              <span className="text-[10px] font-extrabold text-[var(--m-text-heading)]">{s.value}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div className={cn("h-full rounded-full", s.color)} style={{ width: `${s.value}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">Top Topics</p>
        <div className="flex flex-wrap gap-1.5">
          {topics.map((t) => (
            <span key={t} className="rounded-full bg-[var(--m-bg-secondary)] border border-[var(--m-border-primary)] px-2.5 py-1 text-[10px] font-bold text-[var(--m-text-secondary)]">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Feature Data ────────────────────────────────────────────────────────────

interface FeatureItem {
  id: string;
  num: string;
  title: string;
  shortTitle: string;
  desc: string;
  highlight: string;
  icon: LucideIcon;
  mockup: React.ComponentType;
}

const FEATURES: FeatureItem[] = [
  {
    id: "auto-replies",
    num: "01",
    title: "Human-Like Customer Support",
    shortTitle: "AI Support",
    desc: "Delight customers with fast, empathetic, and context-aware conversations that feel like chatting with a real agent. Available 24/7 across all time zones.",
    highlight: "Instant, context-aware support 24/7",
    icon: MessageCircle,
    mockup: AutoRepliesMockup,
  },
  {
    id: "lead-qualification",
    num: "02",
    title: "Smart Product Recommendations",
    shortTitle: "Recommendations",
    desc: "Boost sales with spot-on product recommendations based on user behavior, purchase history, and stated preferences — all within the WhatsApp conversation.",
    highlight: "Personalized recommendations from chat data",
    icon: Filter,
    mockup: LeadQualificationMockup,
  },
  {
    id: "appointment-booking",
    num: "03",
    title: "Effortless Appointment Scheduling",
    shortTitle: "Scheduling",
    desc: "Streamline client bookings by collecting details and automatically syncing appointments with your calendar. Reduce scheduling conflicts and no-shows while providing a seamless booking experience.",
    highlight: "Zero-friction booking inside WhatsApp",
    icon: CalendarClock,
    mockup: AppointmentBookingMockup,
  },
  {
    id: "smart-handoff",
    num: "04",
    title: "Smart Human Handoff",
    shortTitle: "Handoff",
    desc: "AI automatically escalates to a human agent when confidence drops, the topic is sensitive, or the customer explicitly requests human help — with full context transferred.",
    highlight: "Seamless escalation with full context",
    icon: Users,
    mockup: SmartHandoffMockup,
  },
  {
    id: "multilingual",
    num: "05",
    title: "Multi-Language Support",
    shortTitle: "Multilingual",
    desc: "Auto-detects the customer's language and replies fluently in that language. Supports 50+ languages including Hindi, Arabic, Spanish, French, and regional Indian languages.",
    highlight: "50+ languages · Auto-detect · Text + Voice",
    icon: Globe,
    mockup: MultilingualMockup,
  },
  {
    id: "crm-sync",
    num: "06",
    title: "Automated Financial Tasks",
    shortTitle: "Finance AI",
    desc: "From payment reminders to instant account updates, simplify your financial interactions. The AI handles EMI reminders, balance queries, and payment link delivery automatically.",
    highlight: "Payment reminders & account queries automated",
    icon: Database,
    mockup: CRMSyncMockup,
  },
  {
    id: "campaign-followup",
    num: "07",
    title: "Campaign Follow-up AI",
    shortTitle: "Campaign AI",
    desc: "AI continues conversations started by broadcast campaigns — responding to replies, answering questions, and converting broadcast opens to sales with personalized follow-ups.",
    highlight: "Turn broadcast replies into live sales",
    icon: Megaphone,
    mockup: CampaignFollowupMockup,
  },
  {
    id: "ai-analytics",
    num: "08",
    title: "Smart Feedback Collection",
    shortTitle: "Feedback AI",
    desc: "Easily collect and analyze valuable feedback with interactive, low-friction surveys. Increase response rates with real-time, personalized interactions and instant sentiment analysis.",
    highlight: "Automated surveys · Sentiment analysis",
    icon: BarChart3,
    mockup: AIAnalyticsMockup,
  },
];

// ─── Main Component ──────────────────────────────────────────────────────────

export function AIFeatures() {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(FEATURES[0].id);
  const activeFeature = FEATURES.find((f) => f.id === activeId) ?? FEATURES[0];
  const ActiveMockup = activeFeature.mockup;

  return (
    <section
      id="ai-features"
      className="relative overflow-x-clip bg-[var(--m-bg-primary)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-500">
            AI Chatbot Capabilities
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            Built for Businesses That Want to Scale
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            No matter your industry — retail, finance, healthcare, travel, or beyond — ChatNexGen's AI WhatsApp Chatbot automates your most important workflows on autopilot.
          </p>
        </div>

        {/* Mobile horizontal pill selector */}
        <div
          role="tablist"
          aria-label="AI automation features"
          className="flex lg:hidden items-center gap-2 overflow-x-auto pb-3 mb-5 scrollbar-hover"
        >
          {FEATURES.map((feature) => {
            const active = feature.id === activeId;
            const Icon = feature.icon;
            return (
              <button
                key={feature.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(feature.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all",
                  active
                    ? "border-emerald-700 bg-[#00C975] text-[#ffffff] shadow-xs hover:bg-[#00B368]"
                    : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]"
                )}
              >
                <Icon className="size-3.5" />
                {feature.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Split-panel Desktop Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-6 lg:gap-8 lg:items-stretch">
          {/* Desktop Left Rail */}
          <div
            role="tablist"
            aria-label="AI automation features"
            aria-orientation="vertical"
            className="hidden lg:flex flex-col justify-between gap-2.5 h-full"
          >
            {FEATURES.map((feature) => {
              const active = feature.id === activeId;
              const Icon = feature.icon;
              return (
                <button
                  key={feature.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(feature.id)}
                  className={cn(
                    "group flex flex-1 items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all",
                    active
                      ? "border-emerald-500 bg-[var(--m-bg-secondary)] shadow-[0_10px_30px_rgba(0,201,117,0.10)]"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)]/60 hover:border-emerald-500/40 hover:bg-[var(--m-bg-secondary)]"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl transition-colors",
                      active
                        ? "bg-[#00C975] text-[#ffffff]"
                        : "bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500/15"
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[var(--m-text-heading)] truncate">
                        {feature.title}
                      </span>
                      <span className="text-[10px] font-bold text-slate-600">
                        {feature.num}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 truncate">
                      {feature.highlight}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Interactive Sandbox */}
          <div
            role="tabpanel"
            aria-label={activeFeature.title}
            className="flex h-full flex-col rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 sm:p-7 shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeFeature.id}
                initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduced ? 0 : -6 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
                className="flex flex-1 flex-col justify-between gap-5"
              >
                <div className="border-b border-[var(--m-border-primary)] pb-4 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                      Feature {activeFeature.num} · Interactive Sandbox
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      {activeFeature.highlight}
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl sm:text-2xl font-extrabold text-[var(--m-text-heading)]">
                    {activeFeature.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[var(--m-text-tertiary)] leading-relaxed">
                    {activeFeature.desc}
                  </p>
                </div>

                {/* Live Interactive Component */}
                <div className="flex-1 flex flex-col justify-center">
                  <ActiveMockup />
                </div>

                {/* Sandbox Quick Navigation Footer */}
                <div className="flex items-center justify-between border-t border-[var(--m-border-primary)] pt-4 shrink-0">
                  <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                    Capability {activeFeature.num} of {String(FEATURES.length).padStart(2, "0")}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = FEATURES.findIndex((f) => f.id === activeId);
                        const prev = FEATURES[(idx - 1 + FEATURES.length) % FEATURES.length];
                        setActiveId(prev.id);
                      }}
                      className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] px-3 py-1.5 text-xs font-bold text-[var(--m-text-secondary)] transition-colors hover:border-emerald-500/50 hover:text-emerald-500"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = FEATURES.findIndex((f) => f.id === activeId);
                        const next = FEATURES[(idx + 1) % FEATURES.length];
                        setActiveId(next.id);
                      }}
                      className="rounded-lg bg-[#00C975] px-3 py-1.5 text-xs font-bold text-[#ffffff] transition-colors hover:bg-[#00B368]"
                    >
                      Next Feature
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
