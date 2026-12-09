"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  CalendarClock,
  FileCheck2,
  Filter,
  Layers,
  Megaphone,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AnalyticsMockup,
  AudienceSegmentationMockup,
  BulkCampaignMockup,
  ContactManagementMockup,
  InteractiveMessageMockup,
  MessageTemplateMockup,
  PersonalizedMessageMockup,
  SchedulingMockup,
} from "./ui/FeatureMockups";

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
    id: "bulk-campaigns",
    num: "01",
    title: "Bulk Campaigns",
    shortTitle: "Bulk Campaigns",
    desc: "Send WhatsApp broadcasts to thousands of opted-in contacts in a single batch with automated queue pacing and live delivery telemetry.",
    highlight: "Pause, resume & monitor live batch progress",
    icon: Megaphone,
    mockup: BulkCampaignMockup,
  },
  {
    id: "contact-management",
    num: "02",
    title: "Contact Management & CSV Import",
    shortTitle: "Contacts & CSV",
    desc: "Import contacts via CSV, Excel, or CRM webhooks. Search by tag or city and verify opt-in consent status before every send.",
    highlight: "Searchable directory with instant CSV import",
    icon: Users,
    mockup: ContactManagementMockup,
  },
  {
    id: "message-templates",
    num: "03",
    title: "Pre-Approved Message Templates",
    shortTitle: "Templates",
    desc: "Submit and manage Meta-approved Marketing, Utility, and Authentication templates with live variable preview before publishing.",
    highlight: "Category tabs & live variable injection",
    icon: FileCheck2,
    mockup: MessageTemplateMockup,
  },
  {
    id: "audience-segmentation",
    num: "04",
    title: "Audience Segmentation",
    shortTitle: "Segmentation",
    desc: "Slice your audience by tags, location, engagement recency, and opt-in state so every broadcast lands with maximum relevance.",
    highlight: "Dynamic recipient count recalculation",
    icon: Filter,
    mockup: AudienceSegmentationMockup,
  },
  {
    id: "personalization",
    num: "05",
    title: "Message Personalization",
    shortTitle: "Personalization",
    desc: "Map dynamic customer attributes like first name, order details, or appointment slot directly into each private 1:1 WhatsApp chat.",
    highlight: "1:1 custom merge tags per recipient",
    icon: Sparkles,
    mockup: PersonalizedMessageMockup,
  },
  {
    id: "carousel-buttons",
    num: "06",
    title: "Carousel Cards & Interactive Buttons",
    shortTitle: "Carousels & CTAs",
    desc: "Showcase multi-card product carousels with Quick Reply buttons and tracked URL CTAs inside the WhatsApp conversation.",
    highlight: "Multi-card slider with interactive CTA taps",
    icon: Layers,
    mockup: InteractiveMessageMockup,
  },
  {
    id: "scheduling",
    num: "07",
    title: "Campaign Scheduling",
    shortTitle: "Scheduling",
    desc: "Schedule product launches, festive sales, and reminders up to 60 days ahead across IST, GST, EST, or UTC timezones.",
    highlight: "60-day multi-timezone broadcast planner",
    icon: CalendarClock,
    mockup: SchedulingMockup,
  },
  {
    id: "analytics-retargeting",
    num: "08",
    title: "Real-Time Analytics & Smart Retargeting",
    shortTitle: "Analytics & Retarget",
    desc: "Track Sent, Delivered, Read, Clicked, and Replied counts in real time — then retarget unread or clicked contacts in one click.",
    highlight: "1-click follow-ups for unread & clicked users",
    icon: BarChart3,
    mockup: AnalyticsMockup,
  },
];

export function BroadcastingFeatures() {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(FEATURES[0].id);
  const activeFeature = FEATURES.find((f) => f.id === activeId) ?? FEATURES[0];
  const ActiveMockup = activeFeature.mockup;

  return (
    <section
      id="features-workbench"
      className="relative overflow-x-clip bg-[var(--m-bg-primary)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-500">
            Interactive Feature Explorer
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            WhatsApp Broadcast: Key Features
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            Explore every broadcasting capability hands-on. Click any feature below to test the
            live interactive workbench.
          </p>
        </div>

        {/* Mobile horizontal pill selector */}
        <div
          role="tablist"
          aria-label="WhatsApp broadcast features"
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
            aria-label="WhatsApp broadcast features"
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
