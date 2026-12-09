"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Building2,
  Car,
  CheckCheck,
  CheckCircle2,
  GraduationCap,
  Landmark,
  Plane,
  ShoppingCart,
  Stethoscope,
  Store,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface IndustryTemplate {
  id: string;
  name: string;
  icon: LucideIcon;
  senderName: string;
  templateName: string;
  category: "Utility" | "Marketing";
  header: string;
  message: string;
  buttons: string[];
  metrics: {
    openRate: string;
    ctr: string;
    responseTime: string;
  };
  useCases: string[];
}

const INDUSTRIES: IndustryTemplate[] = [
  {
    id: "healthcare",
    name: "Healthcare",
    icon: Stethoscope,
    senderName: "CarePlus Diagnostics",
    templateName: "patient_visit_reminder",
    category: "Utility",
    header: "Appointment Confirmed",
    message:
      "Hi Priya, your Annual Health Screening is scheduled for tomorrow at 9:30 AM with Dr. Rao. Please fast for 10 hours prior to sample collection.",
    buttons: ["Confirm Visit", "Reschedule Slot"],
    metrics: { openRate: "98.6%", ctr: "62%", responseTime: "< 2 mins" },
    useCases: [
      "Automated appointment reminders that cut patient no-shows",
      "Instant PDF lab report delivery & follow-up check-ins",
      "Preventive dental/eye checkup recall broadcasts",
    ],
  },
  {
    id: "ecommerce",
    name: "E-commerce",
    icon: ShoppingCart,
    senderName: "Aura Botanicals",
    templateName: "restock_vip_drop",
    category: "Marketing",
    header: "Back in Stock: Vitamin C Serum",
    message:
      "Hi Rohan, your waitlisted HydraGlow Vitamin C Serum is back in stock! Enjoy 20% off for VIP subscribers today using code GLOW20.",
    buttons: ["Shop Now (20% Off)", "View Bestsellers"],
    metrics: { openRate: "97.9%", ctr: "48%", responseTime: "Instant" },
    useCases: [
      "Back-in-stock & flash sale alerts with 1-tap checkout links",
      "Abandoned cart recovery nudges with personalized discount codes",
      "COD confirmation & live order tracking broadcasts",
    ],
  },
  {
    id: "real-estate",
    name: "Real Estate",
    icon: Building2,
    senderName: "Skyline Residences",
    templateName: "site_visit_invite",
    category: "Marketing",
    header: "Private Weekend Viewing",
    message:
      "Hi Arjun, Phase 2 sky-deck 3BHK units open this Saturday. Download the floor-plan brochure or reserve a private chauffeur site visit below.",
    buttons: ["Book Site Visit", "Get Floor Plan PDF"],
    metrics: { openRate: "96.4%", ctr: "44%", responseTime: "< 5 mins" },
    useCases: [
      "New project pre-launch alerts with brochure PDFs & site maps",
      "Weekend site-visit slot confirmations & location pins",
      "Payment milestone & possession update broadcasts",
    ],
  },
  {
    id: "education",
    name: "Education",
    icon: GraduationCap,
    senderName: "Apex Academy",
    templateName: "cohort_deadline_alert",
    category: "Utility",
    header: "Scholarship Window Closing",
    message:
      "Hi Sneha, applications for the Fall 2026 Data Science Cohort close in 48 hours. Complete your 2-step profile to lock your merit waiver.",
    buttons: ["Complete Application", "Speak to Counselor"],
    metrics: { openRate: "98.2%", ctr: "54%", responseTime: "< 3 mins" },
    useCases: [
      "Admission deadline nudges & scholarship eligibility alerts",
      "Live webinar / demo class links sent 15 minutes before start",
      "Fee receipt & exam schedule broadcasts to students and parents",
    ],
  },
  {
    id: "finance",
    name: "Finance",
    icon: Landmark,
    senderName: "Crest Wealth",
    templateName: "kyc_preapproved_offer",
    category: "Utility",
    header: "Pre-Approved Limit Ready",
    message:
      "Hi Vikram, your zero-paperwork credit line of $15,000 is ready for instant activation. Review transparent terms directly in your portal.",
    buttons: ["Review Offer", "Request Callback"],
    metrics: { openRate: "98.8%", ctr: "51%", responseTime: "< 2 mins" },
    useCases: [
      "Policy renewal & EMI due-date reminders with instant pay links",
      "KYC document completion nudges for faster onboarding",
      "Pre-approved credit & wealth advisory webinar invitations",
    ],
  },
  {
    id: "travel",
    name: "Travel",
    icon: Plane,
    senderName: "Vista Escapes",
    templateName: "itinerary_boarding_pass",
    category: "Utility",
    header: "Your Bali Itinerary is Ready",
    message:
      "Hi Meera, your check-in opens tomorrow at 11:00 AM. Tap below to access your airport transfer voucher and day-by-day curated guide.",
    buttons: ["Download Voucher", "24/7 Concierge"],
    metrics: { openRate: "99.1%", ctr: "67%", responseTime: "< 1 min" },
    useCases: [
      "Flight/hotel booking vouchers & live itinerary change alerts",
      "Seasonal holiday package broadcasts to past travelers",
      "Airport pickup coordination & destination concierge upsells",
    ],
  },
  {
    id: "automobile",
    name: "Automobile",
    icon: Car,
    senderName: "Zenith Motors",
    templateName: "periodic_service_due",
    category: "Utility",
    header: "10,000 km Service Due",
    message:
      "Hi Kabir, your EV SUV is due for its complimentary 20-point inspection this month. Book a doorstep pickup or service bay in two taps.",
    buttons: ["Book Service Bay", "Book Test Drive"],
    metrics: { openRate: "97.5%", ctr: "49%", responseTime: "< 4 mins" },
    useCases: [
      "Periodic vehicle service & insurance renewal reminders",
      "New model launch & weekend test-drive booking broadcasts",
      "Live service bay status & digital invoice sharing",
    ],
  },
  {
    id: "retail",
    name: "Retail",
    icon: Store,
    senderName: "Metro Lifestyle",
    templateName: "loyalty_in_store_vip",
    category: "Marketing",
    header: "1,450 Loyalty Points Expiring",
    message:
      "Hi Ananya, you have 1,450 points ($29 value) ready to redeem in-store or online this weekend. Show your WhatsApp pass at checkout!",
    buttons: ["Show Loyalty Pass", "Find Nearest Store"],
    metrics: { openRate: "97.2%", ctr: "46%", responseTime: "Instant" },
    useCases: [
      "Loyalty point balance alerts & birthday reward vouchers",
      "Store-opening & local weekend trunk-show invitations",
      "Digital e-receipts with instant post-visit feedback rating",
    ],
  },
];

export function IndustriesSection() {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(INDUSTRIES[0].id);
  const current = INDUSTRIES.find((i) => i.id === activeId) ?? INDUSTRIES[0];

  return (
    <section
      id="industries"
      className="relative overflow-x-clip bg-[var(--m-bg-mint)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-500">
            Industry Broadcast Templates
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            WhatsApp Broadcasting Across Industries
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            Select your industry to preview high-converting WhatsApp broadcast templates, expected
            engagement benchmarks, and real-world use cases.
          </p>
        </div>

        {/* Industry Tab Switcher */}
        <div
          role="tablist"
          aria-label="Industries using WhatsApp broadcasting"
          className="flex flex-wrap items-center justify-center gap-2 mb-8"
        >
          {INDUSTRIES.map((ind) => {
            const Icon = ind.icon;
            const active = ind.id === activeId;
            return (
              <button
                key={ind.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(ind.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all",
                  active
                    ? "border-[#00C975] bg-[#00C975] text-[#ffffff] shadow-sm hover:bg-[#00B368]"
                    : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:border-emerald-500/40 hover:text-[var(--m-text-heading)]"
                )}
              >
                <Icon className="size-3.5" />
                {ind.name}
              </button>
            );
          })}
        </div>

        {/* Dynamic Industry Showcase */}
        <div
          role="tabpanel"
          aria-label={current.name}
          className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 sm:p-8 shadow-sm"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: reduced ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -6 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              {/* Left: Use Cases & Expected Metrics */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500">
                    <current.icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-xl font-extrabold text-[var(--m-text-heading)]">
                      {current.name} Broadcast Playbook
                    </h3>
                    <p className="text-xs text-slate-600">
                      Template: <span className="font-mono">{current.templateName}</span> ·{" "}
                      {current.category}
                    </p>
                  </div>
                </div>

                {/* Expected Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: "Expected Open Rate", value: current.metrics.openRate },
                    { label: "Avg Button CTR", value: current.metrics.ctr },
                    { label: "Reply Velocity", value: current.metrics.responseTime },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5"
                    >
                      <p className="text-lg sm:text-xl font-extrabold text-emerald-500 tabular-nums">
                        {m.value}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-600">
                        {m.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 3 Concrete Use Cases */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Top 3 {current.name} Use Cases
                  </p>
                  <ul className="space-y-2.5">
                    {current.useCases.map((uc) => (
                      <li
                        key={uc}
                        className="flex items-start gap-2.5 text-sm text-[var(--m-text-secondary)]"
                      >
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                        <span>{uc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right: Live WhatsApp Industry Phone Preview */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-[var(--m-border-primary)] shadow-md max-w-md mx-auto">
                  <div className="flex items-center justify-between bg-[#075E54] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-8 place-items-center rounded-full bg-white/15 text-xs font-extrabold text-[#ffffff]">
                        {current.senderName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#ffffff]">{current.senderName}</p>
                        <p className="text-[10px] text-[#d1fae5]">Official WhatsApp Business</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffffff]">
                      {current.category}
                    </span>
                  </div>

                  <div className="bg-[#EFEAE2] p-4 space-y-2">
                    <div className="rounded-xl rounded-tl-none bg-[#ffffff] p-3.5 shadow-xs">
                      <p className="text-xs font-extrabold text-[#0f172a]">{current.header}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
                        {current.message}
                      </p>
                      <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-[#64748b]">
                        <span>10:30 AM</span>
                        <CheckCheck className="size-3 text-[#0ea5e9]" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {current.buttons.map((btn) => (
                        <div
                          key={btn}
                          className="rounded-lg bg-[#ffffff] py-2 px-2 text-center text-[11px] font-bold text-emerald-500 shadow-xs"
                        >
                          {btn}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
