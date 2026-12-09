"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  MessageSquareText,
  Play,
  RotateCcw,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { cn } from "@/lib/utils";

type TemplateId = "flash_sale" | "order_update" | "appointment";
type ButtonStyle = "quick_replies" | "cta_link";

interface BroadcastTemplate {
  id: TemplateId;
  label: string;
  category: "Marketing" | "Utility";
  header: string;
  rawBody: string;
  personalizedBody: string;
  footer: string;
  quickReplies: string[];
  ctaLabel: string;
  ctaUrl: string;
  audienceCount: number;
  targets: {
    sent: number;
    delivered: number;
    read: number;
    clicked: number;
  };
}

const TEMPLATES: BroadcastTemplate[] = [
  {
    id: "flash_sale",
    label: "Flash Sale",
    category: "Marketing",
    header: "Weekend VIP Drop is Live",
    rawBody:
      "Hi {{first_name}}, enjoy {{discount}} off your next order with code {{coupon}}. Valid until Sunday 11:59 PM.",
    personalizedBody:
      "Hi Priya, enjoy 30% OFF your next order with code VIP30. Valid until Sunday 11:59 PM.",
    footer: "Reply STOP to opt out",
    quickReplies: ["Claim 30% Off", "Browse Catalog"],
    ctaLabel: "Shop VIP Sale (Tracked)",
    ctaUrl: "shop.brand.co/vip30",
    audienceCount: 2500,
    targets: { sent: 2500, delivered: 2460, read: 1968, clicked: 842 },
  },
  {
    id: "order_update",
    label: "Order Update",
    category: "Utility",
    header: "Order Dispatched Today",
    rawBody:
      "Hi {{first_name}}, your order {{order_id}} has left our warehouse and arrives {{delivery_day}}.",
    personalizedBody:
      "Hi Priya, your order #CNG-4829 has left our warehouse and arrives Tomorrow by 6 PM.",
    footer: "ChatNexGen Delivery Alerts",
    quickReplies: ["Reschedule Slot", "Talk to Support"],
    ctaLabel: "Track Live Shipment",
    ctaUrl: "track.brand.co/4829",
    audienceCount: 1840,
    targets: { sent: 1840, delivered: 1825, read: 1690, clicked: 1120 },
  },
  {
    id: "appointment",
    label: "Appointment Reminder",
    category: "Utility",
    header: "Appointment Reminder",
    rawBody:
      "Hi {{first_name}}, reminder for your {{service_name}} tomorrow at {{slot_time}} with {{specialist}}.",
    personalizedBody:
      "Hi Priya, reminder for your Dental Checkup tomorrow at 11:30 AM with Dr. Mehta.",
    footer: "Tap below to confirm or reschedule",
    quickReplies: ["Confirm Visit", "Reschedule"],
    ctaLabel: "Open Booking Pass",
    ctaUrl: "clinic.brand.co/pass",
    audienceCount: 920,
    targets: { sent: 920, delivered: 912, read: 865, clicked: 618 },
  },
];

const LAUNCH_STEPS = [
  {
    title: "Import & segment opted-in contacts",
    desc: "Upload CSVs or sync CRM leads with tags, city, and purchase history.",
  },
  {
    title: "Personalize Meta-approved templates",
    desc: "Inject dynamic variables like {{first_name}}, order IDs, and media headers.",
  },
  {
    title: "Attach Quick Replies & Click Tracking",
    desc: "Measure every link tap and route button replies straight to AI or agents.",
  },
  {
    title: "Simulate, schedule & auto-retarget",
    desc: "Follow up automatically with contacts who didn't read or click your campaign.",
  },
] as const;

export function BroadcastingConversion() {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>("flash_sale");
  const [personalize, setPersonalize] = useState(true);
  const [buttonStyle, setButtonStyle] = useState<ButtonStyle>("quick_replies");
  const [simState, setSimState] = useState<"idle" | "running" | "complete">("idle");
  const [simStep, setSimStep] = useState(0); // 0..100 progress
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const template = TEMPLATES.find((t) => t.id === selectedTemplate) ?? TEMPLATES[0];

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  const handleTemplateChange = (id: TemplateId) => {
    clearTimer();
    setSelectedTemplate(id);
    setSimState("idle");
    setSimStep(0);
  };

  const runSimulation = () => {
    clearTimer();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSimStep(100);
      setSimState("complete");
      return;
    }
    setSimStep(0);
    setSimState("running");
    let current = 0;
    timerRef.current = setInterval(() => {
      current += 4;
      if (current >= 100) {
        setSimStep(100);
        setSimState("complete");
        clearTimer();
      } else {
        setSimStep(current);
      }
    }, 55);
  };

  const resetSimulation = () => {
    clearTimer();
    setSimState("idle");
    setSimStep(0);
  };

  const sentProgress = Math.min(1, simStep / 28);
  const deliveredProgress = Math.max(0, Math.min(1, (simStep - 18) / 35));
  const readProgress = Math.max(0, Math.min(1, (simStep - 42) / 38));
  const clickedProgress = Math.max(0, Math.min(1, (simStep - 62) / 38));

  const liveCounts = {
    sent: simState === "idle" ? 0 : Math.round(template.targets.sent * sentProgress),
    delivered: simState === "idle" ? 0 : Math.round(template.targets.delivered * deliveredProgress),
    read: simState === "idle" ? 0 : Math.round(template.targets.read * readProgress),
    clicked: simState === "idle" ? 0 : Math.round(template.targets.clicked * clickedProgress),
  };

  return (
    <section
      id="live-studio"
      className="relative overflow-x-clip bg-[var(--m-bg-secondary)]/50 border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24 scroll-mt-20"
    >
      <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-14 items-center">
        {/* Left — Copy, 4 steps & CTAs (visible immediately on SSR) */}
        <div className="space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <Sparkles className="size-3.5" />
            Interactive Broadcast Studio
          </span>

          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            Send Your First WhatsApp Broadcast Today
          </h2>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Test how a real ChatNexGen campaign looks and performs before you even sign up. Pick a
            template, toggle variable personalization, and simulate live delivery metrics.
          </p>

          <ul className="space-y-3.5 pt-1">
            {LAUNCH_STEPS.map((item, idx) => (
              <li
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-3.5 shadow-xs"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-xs font-extrabold text-emerald-700">
                  0{idx + 1}
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--m-text-heading)]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/signup"
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-[#ffffff] shadow-[0_6px_24px_rgba(4,120,87,0.28)] transition-all duration-300 hover:-translate-y-px hover:bg-emerald-800"
            >
              Start for Free
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <BookDemoTrigger className="inline-flex items-center justify-center rounded-xl border border-[var(--m-border-secondary)] bg-[var(--m-bg-secondary)] px-6 py-3.5 text-sm font-bold text-[var(--m-text-heading)] transition-all duration-300 hover:border-emerald-600/50 hover:text-emerald-700">
              Book a Demo
            </BookDemoTrigger>
          </div>
        </div>

        {/* Right — Interactive Broadcast Composer & Live WhatsApp Preview */}
        <div className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-4 sm:p-6 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
          {/* Studio Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--m-border-primary)] pb-4">
            <div>
              <p className="text-sm font-extrabold text-[var(--m-text-heading)]">
                Live Broadcast Composer
              </p>
              <p className="text-xs text-slate-600">
                Audience: {template.audienceCount.toLocaleString()} opted-in contacts
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-600/25 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              Meta Approved · {template.category}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-[1fr_1.05fr] gap-5 items-start">
            {/* Composer Controls */}
            <div className="space-y-4">
              {/* Template Switcher */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  1. Choose Template
                </p>
                <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Broadcast template">
                  {TEMPLATES.map((t) => {
                    const active = t.id === selectedTemplate;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleTemplateChange(t.id)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-all",
                          active
                            ? "border-emerald-600 bg-emerald-500/10 text-emerald-800"
                            : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-secondary)] hover:border-emerald-600/40"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <MessageSquareText className="size-3.5 text-emerald-700" />
                          {t.label}
                        </span>
                        <span className="rounded-md bg-[var(--m-bg-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {t.category}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Personalization Toggle */}
              <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck className="size-4 text-emerald-700" />
                    <div>
                      <p className="text-xs font-bold text-[var(--m-text-heading)]">
                        Personalize Variables
                      </p>
                      <p className="text-[10px] text-slate-600">
                        {personalize ? '{{first_name}} → "Priya"' : "Showing raw {{tokens}}"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={personalize}
                    aria-label="Toggle variable personalization"
                    onClick={() => setPersonalize((v) => !v)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                      personalize ? "bg-emerald-700" : "bg-slate-400"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block size-4 transform rounded-full bg-white shadow transition-transform",
                        personalize ? "translate-x-6" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* Button Style Toggle */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  2. Interactive Button Type
                </p>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-1">
                  <button
                    type="button"
                    aria-pressed={buttonStyle === "quick_replies"}
                    onClick={() => setButtonStyle("quick_replies")}
                    className={cn(
                      "rounded-lg px-2.5 py-2 text-[11px] font-bold transition-all",
                      buttonStyle === "quick_replies"
                        ? "bg-emerald-700 text-[#ffffff] shadow-xs hover:bg-emerald-800"
                        : "text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]"
                    )}
                  >
                    Quick Replies
                  </button>
                  <button
                    type="button"
                    aria-pressed={buttonStyle === "cta_link"}
                    onClick={() => setButtonStyle("cta_link")}
                    className={cn(
                      "rounded-lg px-2.5 py-2 text-[11px] font-bold transition-all",
                      buttonStyle === "cta_link"
                        ? "bg-emerald-700 text-[#ffffff] shadow-xs hover:bg-emerald-800"
                        : "text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]"
                    )}
                  >
                    CTA + Click Track
                  </button>
                </div>
              </div>

              {/* Simulate Broadcast Trigger */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={runSimulation}
                  disabled={simState === "running"}
                  className={cn(
                    "flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-[#ffffff] shadow-md transition-all",
                    simState === "running"
                      ? "bg-emerald-800 opacity-90 cursor-wait"
                      : "bg-emerald-700 hover:bg-emerald-800 hover:-translate-y-px"
                  )}
                >
                  <Play className="size-3.5 fill-current" />
                  {simState === "running"
                    ? "Broadcasting..."
                    : simState === "complete"
                    ? "Replay Simulation"
                    : "Simulate Broadcast"}
                </button>
                {simState !== "idle" && (
                  <button
                    type="button"
                    onClick={resetSimulation}
                    aria-label="Reset simulation"
                    className="inline-flex size-10 items-center justify-center rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-secondary)] hover:text-emerald-700"
                  >
                    <RotateCcw className="size-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Live WhatsApp Phone Preview + Telemetry */}
            <div className="space-y-3">
              {/* WhatsApp Phone Frame */}
              <div className="overflow-hidden rounded-2xl border border-[var(--m-border-primary)] shadow-md">
                {/* WA Header */}
                <div className="flex items-center justify-between bg-[#075E54] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-7 place-items-center rounded-full bg-emerald-400/25 text-[11px] font-extrabold text-[#ffffff]">
                      CN
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[#ffffff]">ChatNexGen Store</span>
                        <CheckCircle2 className="size-3 text-[#34d399]" />
                      </div>
                      <span className="block text-[10px] text-[#d1fae5]">Official Business Account</span>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-semibold text-[#ffffff]">
                    1:1 Chat
                  </span>
                </div>

                {/* Chat Wallpaper Area */}
                <div className="bg-[#EFEAE2] p-3.5 space-y-2">
                  <div className="rounded-xl rounded-tl-none bg-[#ffffff] p-3 shadow-xs">
                    <p className="text-xs font-extrabold text-[#0f172a]">{template.header}</p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#334155]">
                      {personalize ? template.personalizedBody : template.rawBody}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-600">
                      <span>{template.footer}</span>
                      <span className="inline-flex items-center gap-0.5">
                        10:42 AM
                        <CheckCheck className="size-3 text-[#0284c7]" />
                      </span>
                    </div>
                  </div>

                  {/* Interactive Buttons inside WhatsApp */}
                  {buttonStyle === "quick_replies" ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      {template.quickReplies.map((btn) => (
                        <div
                          key={btn}
                          className="rounded-lg bg-[#ffffff] py-2 px-2 text-center text-[11px] font-bold text-emerald-700 shadow-xs"
                        >
                          {btn}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg bg-[#ffffff] py-2 px-3 text-center shadow-xs">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0369a1]">
                        <ExternalLink className="size-3" />
                        {template.ctaLabel}
                      </span>
                      <span className="block text-[10px] text-slate-600">{template.ctaUrl}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Animated Delivery Telemetry Panel */}
              <div
                aria-live="polite"
                className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-3.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Campaign Telemetry
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold",
                      simState === "complete"
                        ? "bg-emerald-500/15 text-emerald-700"
                        : simState === "running"
                        ? "bg-amber-500/15 text-amber-800"
                        : "bg-slate-500/10 text-slate-600"
                    )}
                  >
                    {simState === "complete"
                      ? "Completed"
                      : simState === "running"
                      ? `Dispatching ${simStep}%`
                      : "Ready to Simulate"}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--m-bg-tertiary)] mb-3">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00C975] to-teal-500 transition-all duration-75"
                    style={{ width: `${simStep}%` }}
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Sent", val: liveCounts.sent, color: "text-[var(--m-text-heading)]" },
                    { label: "Delivered", val: liveCounts.delivered, color: "text-emerald-700" },
                    { label: "Read", val: liveCounts.read, color: "text-teal-700" },
                    { label: "Clicked", val: liveCounts.clicked, color: "text-sky-700" },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] py-2 px-1"
                    >
                      <p className={cn("text-sm font-extrabold tabular-nums", stat.color)}>
                        {stat.val.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-600">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
