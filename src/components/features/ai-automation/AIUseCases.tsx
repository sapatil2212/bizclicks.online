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

interface AIIndustry {
  id: string;
  name: string;
  icon: LucideIcon;
  senderName: string;
  aiUseCase: string;
  metrics: {
    responseRate: string;
    automation: string;
    timeSaved: string;
  };
  useCases: string[];
  phoneQuestion: string;
  phoneAnswer: string;
}

const INDUSTRIES: AIIndustry[] = [
  {
    id: "healthcare",
    name: "Healthcare",
    icon: Stethoscope,
    senderName: "CarePlus AI Agent",
    aiUseCase: "Patient Appointment Booking & Pre-screening",
    metrics: {
      responseRate: "99.1%",
      automation: "78%",
      timeSaved: "4.2 hrs/day",
    },
    useCases: [
      "AI books appointments and sends reminders — zero receptionist calls",
      "Symptom pre-screening chatbot routes urgent cases to doctors instantly",
      "Medication & follow-up reminders sent automatically post-visit",
    ],
    phoneQuestion: "What times are available tomorrow?",
    phoneAnswer:
      "I can book you for 10:00 AM or 2:30 PM tomorrow with Dr. Rao. Which works best? 😊",
  },
  {
    id: "ecommerce",
    name: "E-commerce",
    icon: ShoppingCart,
    senderName: "Aura Shop AI",
    aiUseCase: "Order Support, Cart Recovery & Product Queries",
    metrics: {
      responseRate: "98.7%",
      automation: "81%",
      timeSaved: "6.1 hrs/day",
    },
    useCases: [
      "AI answers product queries and stock availability instantly",
      "Abandoned cart recovery with personalized discount offers",
      "Order status and delivery tracking via WhatsApp AI",
    ],
    phoneQuestion: "Where is my order #4521?",
    phoneAnswer:
      "Your order #4521 is out for delivery! Expected by 5 PM today. Track live here 📦",
  },
  {
    id: "real-estate",
    name: "Real Estate",
    icon: Building2,
    senderName: "Skyline AI Agent",
    aiUseCase: "Lead Qualification & Site Visit Booking",
    metrics: {
      responseRate: "97.4%",
      automation: "69%",
      timeSaved: "3.8 hrs/day",
    },
    useCases: [
      "AI qualifies buyer intent, budget, and timeline from chat",
      "Property brochures and virtual tour links sent instantly on request",
      "Site visit scheduling with location pin confirmation",
    ],
    phoneQuestion: "I'm looking for a 3BHK under ₹80L",
    phoneAnswer:
      "Great choice! I have 3 options in Whitefield under ₹80L. Want me to send the floor plans? 🏢",
  },
  {
    id: "education",
    name: "Education",
    icon: GraduationCap,
    senderName: "Apex Academy AI",
    aiUseCase: "Admission Queries, Course Guidance & Fee Reminders",
    metrics: {
      responseRate: "98.5%",
      automation: "74%",
      timeSaved: "5.3 hrs/day",
    },
    useCases: [
      "AI answers admission queries and eligibility questions 24/7",
      "Course recommendation based on student's goals and background",
      "Fee payment reminders and deadline alerts sent automatically",
    ],
    phoneQuestion: "Am I eligible for the Data Science course?",
    phoneAnswer:
      "Based on your background you qualify! Applications close in 48 hrs. Want me to start your application? 🎓",
  },
  {
    id: "finance",
    name: "Finance",
    icon: Landmark,
    senderName: "Crest Wealth AI",
    aiUseCase: "Loan Queries, KYC Guidance & Policy Renewals",
    metrics: {
      responseRate: "99.3%",
      automation: "72%",
      timeSaved: "4.9 hrs/day",
    },
    useCases: [
      "AI explains loan products, EMIs, and eligibility conversationally",
      "KYC document collection guided step-by-step via WhatsApp",
      "Policy renewal reminders with instant payment links",
    ],
    phoneQuestion: "What's the EMI for ₹5L personal loan?",
    phoneAnswer:
      "For ₹5L at 12% over 24 months, your EMI is ₹2,352. Apply now for instant approval! 💳",
  },
  {
    id: "travel",
    name: "Travel",
    icon: Plane,
    senderName: "Vista Travel AI",
    aiUseCase: "Booking Management, Voucher Delivery & Upsells",
    metrics: {
      responseRate: "99.5%",
      automation: "83%",
      timeSaved: "7.2 hrs/day",
    },
    useCases: [
      "AI handles booking inquiries, itinerary queries, and change requests 24/7",
      "Instant voucher and boarding pass delivery via WhatsApp",
      "Upsell travel add-ons conversationally during the booking flow",
    ],
    phoneQuestion: "Can I change my flight to Monday?",
    phoneAnswer:
      "I can change your BOM→DEL flight to Monday Oct 7. The fare difference is ₹850. Confirm change? ✈️",
  },
  {
    id: "automobile",
    name: "Automobile",
    icon: Car,
    senderName: "Zenith Motors AI",
    aiUseCase: "Service Booking, Status Updates & Test Drive Scheduling",
    metrics: {
      responseRate: "97.8%",
      automation: "67%",
      timeSaved: "3.5 hrs/day",
    },
    useCases: [
      "AI books service appointments and sends pre-visit checklists",
      "New model launch inquiries with spec sheets and test drive booking",
      "Service status updates and digital invoice delivery via WhatsApp",
    ],
    phoneQuestion: "My car needs servicing",
    phoneAnswer:
      "I'll book a doorstep pickup for your EV SUV. Available slots: Tue 10AM or Wed 2PM. Which works? 🚗",
  },
  {
    id: "retail",
    name: "Retail",
    icon: Store,
    senderName: "Metro Retail AI",
    aiUseCase: "Availability Queries, Loyalty & Post-Purchase AI",
    metrics: {
      responseRate: "98.1%",
      automation: "76%",
      timeSaved: "5.8 hrs/day",
    },
    useCases: [
      "AI handles size/availability queries and shows alternatives instantly",
      "Loyalty points balance and redemption guidance conversationally",
      "Post-purchase follow-up and review collection automated via AI",
    ],
    phoneQuestion: "Do you have size M in the blue jacket?",
    phoneAnswer:
      "Yes! The blue jacket in size M is in stock at Koramangala and Indiranagar. Reserve one? 🛍️",
  },
];

export function AIUseCases() {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(INDUSTRIES[0].id);
  const current = INDUSTRIES.find((i) => i.id === activeId) ?? INDUSTRIES[0];

  return (
    <section
      id="ai-use-cases"
      className="relative overflow-x-clip bg-[var(--m-bg-primary)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-500">
            Industries We Power
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            AI WhatsApp Chatbot for Every Industry
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            From healthcare to finance, retail to real estate — ChatNexGen's AI Chatbot automates customer conversations, qualifies leads, and books appointments 24/7 without human intervention.
          </p>
        </div>

        {/* Industry Tab Switcher */}
        <div
          role="tablist"
          aria-label="Industries using AI automation"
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
              {/* Left: Use Cases & Metrics */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500">
                    <current.icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-xl font-extrabold text-[var(--m-text-heading)]">
                      {current.name} AI Automation
                    </h3>
                    <p className="text-xs text-slate-600">{current.aiUseCase}</p>
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: "AI Response Rate", value: current.metrics.responseRate },
                    { label: "Automation %", value: current.metrics.automation },
                    { label: "Time Saved", value: current.metrics.timeSaved },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5"
                    >
                      <p className="text-lg sm:text-xl font-extrabold text-emerald-500 tabular-nums">
                        {m.value}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-600">{m.label}</p>
                    </div>
                  ))}
                </div>

                {/* Use Cases */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Top 3 {current.name} AI Use Cases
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

              {/* Right: WhatsApp AI Phone Preview */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-[var(--m-border-primary)] shadow-md max-w-md mx-auto">
                  {/* Chat Header */}
                  <div className="flex items-center justify-between bg-[#075E54] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-8 place-items-center rounded-full bg-white/15 text-xs font-extrabold text-[#ffffff]">
                        {current.senderName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#ffffff]">{current.senderName}</p>
                        <p className="text-[10px] text-[#d1fae5]">AI Agent · 24/7 Online</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffffff]">
                      AI
                    </span>
                  </div>

                  {/* Chat Body */}
                  <div className="bg-[#EFEAE2] p-4 space-y-2">
                    {/* User message */}
                    <div className="flex justify-end">
                      <div className="rounded-xl rounded-tr-none bg-[#ffffff] p-3 shadow-xs max-w-[85%]">
                        <p className="text-xs text-[#334155]">{current.phoneQuestion}</p>
                        <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-[#64748b]">
                          <span>10:30 AM</span>
                          <CheckCheck className="size-3 text-[#0ea5e9]" />
                        </div>
                      </div>
                    </div>

                    {/* AI response */}
                    <div className="flex justify-start">
                      <div className="rounded-xl rounded-tl-none bg-[#DCF8C6] p-3 shadow-xs max-w-[85%]">
                        <p className="text-[9px] font-bold text-emerald-700 mb-1 uppercase tracking-wide">
                          AI Auto-Responder
                        </p>
                        <p className="text-xs text-[#111]">{current.phoneAnswer}</p>
                        <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-[#64748b]">
                          <span>10:30 AM</span>
                          <CheckCheck className="size-3 text-[#0ea5e9]" />
                        </div>
                      </div>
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
