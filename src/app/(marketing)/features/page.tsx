import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { AIChatWrapper } from "@/components/features/features-page/AIChatWrapper";
import { FeatureLinks } from "@/components/features/clinic/clinic-sections";

export const metadata: Metadata = {
  title: "ChatNexGen Features — WhatsApp Broadcasting, AI Agents, Team Inbox & CRM",
  description:
    "Explore every ChatNexGen feature: WhatsApp broadcasting, AI chat agents, shared team inbox, CRM deal pipelines, appointment booking, Click-to-WhatsApp ads, and integrations — all built on the official Meta Cloud API.",
  alternates: { canonical: "/features" },
};

export default function FeaturesPage() {
  return (
    <div className="w-full flex flex-col">
      {/* ── SECTION 1 — Hero ── */}
      <style>{`
        .features-hero-bg { background: linear-gradient(135deg, #07120e 0%, #0a1b14 100%); }
        [data-mtheme="light"] .features-hero-bg { background: linear-gradient(135deg, #f8fdfa 0%, #eef9f3 100%); }
      `}</style>
      <section className="features-hero-bg relative -mt-16 overflow-x-clip pt-28 pb-6 sm:pt-[120px] lg:pt-32 px-8 sm:px-20 lg:px-32 border-b border-[var(--m-border-primary)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--m-grid-stroke)_1px,transparent_1px),linear-gradient(to_bottom,var(--m-grid-stroke)_1px,transparent_1px)] bg-[size:16px_16px] opacity-60 [mask-image:radial-gradient(ellipse_at_center,rgba(0,0,0,0.6)_0%,transparent_70%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,rgba(0,0,0,0.6)_0%,transparent_70%)]"
        />
        <div className="relative z-10 mx-auto max-w-3xl text-center space-y-6 py-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
            Platform Overview
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--m-text-heading)] sm:text-5xl lg:text-[3rem] lg:leading-[1.1]">
            Every Tool Your Business Needs to Win on WhatsApp
          </h1>
          <p className="text-sm leading-relaxed text-[var(--m-text-tertiary)] sm:text-base max-w-2xl mx-auto">
            WhatsApp broadcasting, AI chat agents, a shared team inbox, CRM pipelines, appointment booking, and Click-to-WhatsApp ads — all connected in one platform built on the official Meta Cloud API.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2 rounded-lg bg-[#00C975] px-6 py-3 text-sm font-semibold text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 hover:-translate-y-px hover:bg-[#00B368]"
            >
              Get Started Free
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <BookDemoTrigger className="inline-flex items-center gap-2 rounded-lg border border-[var(--m-border-secondary)] bg-[var(--m-bg-secondary)] px-6 py-3 text-sm font-semibold text-[var(--m-text-heading)] shadow-sm transition-all duration-300 hover:border-emerald-500/50 hover:text-emerald-500">
              Book a Demo
            </BookDemoTrigger>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {["Official Meta Cloud API", "0% markup on Meta fees", "Live in under 30 minutes"].map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--m-text-secondary)]">
                <Check className="size-4 stroke-[3] text-emerald-500" />
                {p}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — Feature 1: Broadcasting ── */}
      <section className="bg-[var(--m-bg-primary)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Copy column — left (order-1) */}
          <div className="lg:order-1">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                WhatsApp Broadcasting
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Send Personalised Broadcasts to Thousands — Officially
              </h2>
              <ul className="space-y-3">
                {[
                  "Official Meta Cloud API — zero ban risk",
                  "Meta-approved templates with Quick Reply buttons and CTAs",
                  "Smart retargeting for contacts who didn't open",
                  "Real-time delivery analytics: sent, delivered, read, clicked",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/whatsapp-broadcast"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                Explore Broadcasting →
              </Link>
            </div>
          </div>
          {/* Visual column — right (order-2) */}
          <div className="lg:order-2">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--m-border-primary)] shadow-xl">
              <Image
                src="/images/broadcast/broadcast.webp"
                alt="WhatsApp broadcast dashboard showing campaign analytics"
                width={1200}
                height={800}
                sizes="(min-width: 1024px) 44vw, 90vw"
                priority={true}
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Feature 2: AI Chat Agents ── */}
      <section className="bg-[var(--m-bg-mint)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Visual column — left (order-1 because imageFirst=true) */}
          <div className="lg:order-1">
            <div className="flex justify-center items-center relative">
              <div className="pointer-events-none absolute inset-0 bg-emerald-500/10 blur-[90px]" />
              <AIChatWrapper />
            </div>
          </div>
          {/* Copy column — right (order-2) */}
          <div className="lg:order-2">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                AI Chat Agents
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Reply to Every Customer 24/7 with Intelligent AI
              </h2>
              <ul className="space-y-3">
                {[
                  "Instant auto-replies to FAQs, product queries, and support tickets",
                  "Lead scoring and qualification from natural conversation",
                  "Automatic appointment booking inside the WhatsApp chat",
                  "Smart human handoff when AI confidence drops",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/ai-automation"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                Explore AI Agents →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 4 — Feature 3: Shared Team Inbox ── */}
      <section className="bg-[var(--m-bg-primary)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Copy column — left (order-1) */}
          <div className="lg:order-1">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                Shared Team Inbox
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Every Customer Conversation — One Inbox, Any Team Size
              </h2>
              <ul className="space-y-3">
                {[
                  "Assign conversations to agents with one click",
                  "Real-time typing indicators and read receipts for your team",
                  "Quick replies, notes, and labels keep every chat organised",
                  "CRM deal cards update automatically as conversations progress",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/shared-team-inbox"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                Explore Team Inbox →
              </Link>
            </div>
          </div>
          {/* Visual column — right (order-2): Team Inbox Mockup */}
          <div className="lg:order-2 flex justify-center">
            <div className="w-full max-w-[460px] rounded-2xl border border-[var(--m-border-primary)] bg-[#0d1f17] p-5 shadow-xl space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-sm font-semibold text-white">Team Inbox</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-emerald-400 font-medium">Live</span>
                </span>
              </div>
              {/* Thread 1 */}
              <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                <div className="size-9 shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-xs font-bold text-white">PS</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">Priya Sharma</p>
                  <p className="text-[11px] text-white/50 truncate">Can I reschedule my appt?</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">Rahul</span>
                  <span className="size-4 rounded-full bg-emerald-500 flex items-center justify-center text-[9px] font-bold text-white">3</span>
                </div>
              </div>
              {/* Thread 2 */}
              <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                <div className="size-9 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white">AD</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">Amit Desai</p>
                  <p className="text-[11px] text-white/50 truncate">Interested in Enterprise plan</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">Sarah</span>
                  <span className="size-4 rounded-full bg-emerald-500 flex items-center justify-center text-[9px] font-bold text-white">1</span>
                </div>
              </div>
              {/* Thread 3 */}
              <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                <div className="size-9 shrink-0 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-xs font-bold text-white">TC</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">TechCorp Support</p>
                  <p className="text-[11px] text-white/50 truncate">Invoice query - urgent</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold text-white/40">Unassigned</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 5 — Feature 4: CRM & Deal Pipelines ── */}
      <section className="bg-[var(--m-bg-mint)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Visual column — left (order-1 because imageFirst=true): Kanban Mockup */}
          <div className="lg:order-1 flex justify-center">
            <div className="w-full max-w-[520px] rounded-2xl border border-[var(--m-border-primary)] bg-[#0d1f17] p-5 shadow-xl">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-white">Deal Pipeline</span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-400">4 stages</span>
              </div>
              {/* Columns */}
              <div className="grid grid-cols-4 gap-2">
                {/* Lead */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-white/70 uppercase tracking-wide">Lead</span>
                    <span className="text-[9px] rounded-full bg-white/10 px-1.5 py-0.5 text-white/50">2</span>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-white leading-snug">Priya Shah</p>
                    <p className="text-[10px] text-emerald-500 mt-0.5">₹45K</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-white leading-snug">TechCorp</p>
                    <p className="text-[10px] text-emerald-500 mt-0.5">₹1.2L</p>
                  </div>
                </div>
                {/* Qualified */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-white/70 uppercase tracking-wide">Qualified</span>
                    <span className="text-[9px] rounded-full bg-white/10 px-1.5 py-0.5 text-white/50">2</span>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-white leading-snug">Amit Foods</p>
                    <p className="text-[10px] text-emerald-500 mt-0.5">₹78K</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-white leading-snug">RetailX</p>
                    <p className="text-[10px] text-emerald-500 mt-0.5">₹2.4L</p>
                  </div>
                </div>
                {/* Demo */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-white/70 uppercase tracking-wide">Demo</span>
                    <span className="text-[9px] rounded-full bg-white/10 px-1.5 py-0.5 text-white/50">2</span>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-white leading-snug">Neha Clinics</p>
                    <p className="text-[10px] text-emerald-500 mt-0.5">₹56K</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-white leading-snug">SpeedLog</p>
                    <p className="text-[10px] text-emerald-500 mt-0.5">₹90K</p>
                  </div>
                </div>
                {/* Won */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-white/70 uppercase tracking-wide">Won</span>
                    <span className="text-[9px] rounded-full bg-emerald-500/30 px-1.5 py-0.5 text-emerald-400">2</span>
                  </div>
                  <div className="rounded-lg border border-emerald-400/30 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-emerald-300 leading-snug">MegaMart</p>
                    <p className="text-[10px] text-emerald-400 mt-0.5">₹3.5L</p>
                  </div>
                  <div className="rounded-lg border border-emerald-400/30 bg-[#162b1f] p-2.5">
                    <p className="text-[11px] font-medium text-emerald-300 leading-snug">FoodChain</p>
                    <p className="text-[10px] text-emerald-400 mt-0.5">₹1.8L</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Copy column — right (order-2) */}
          <div className="lg:order-2">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                CRM &amp; Deal Pipelines
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Turn WhatsApp Conversations into a Visual Sales Pipeline
              </h2>
              <ul className="space-y-3">
                {[
                  "Drag-and-drop Kanban pipeline — Lead, Qualified, Demo, Closed",
                  "Every stage change triggers an automatic WhatsApp follow-up",
                  "Contact history, notes, and deal value all in one view",
                  "Filter deals by tag, agent, source, or last activity",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/crm"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                Explore CRM →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 6 — Feature 5: Appointment Booking ── */}
      <section className="bg-[var(--m-bg-primary)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Copy column — left (order-1) */}
          <div className="lg:order-1">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                Appointment Booking
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Patients and Clients Book Without Calling — Directly on WhatsApp
              </h2>
              <ul className="space-y-3">
                {[
                  "AI collects date, time, and service from a natural chat",
                  "Instant slot confirmation sent as a WhatsApp message",
                  "Automated reminders 24h and 1h before the appointment",
                  "Works for clinics, salons, consultants, and service businesses",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/ai-automation"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                See It in Action →
              </Link>
            </div>
          </div>
          {/* Visual column — right (order-2) */}
          <div className="lg:order-2">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--m-border-primary)] shadow-xl">
              <Image
                src="/images/appointment-booking.webp"
                alt="Patient books appointment on WhatsApp and receives instant confirmation"
                width={1200}
                height={800}
                sizes="(min-width: 1024px) 44vw, 90vw"
                priority={false}
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 7 — Feature 6: Click-to-WhatsApp Ads ── */}
      <section className="bg-[var(--m-bg-mint)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Visual column — left (order-1 because imageFirst=true): Ads Mockup */}
          <div className="lg:order-1 flex justify-center">
            <div className="w-full max-w-[460px] rounded-2xl border border-[var(--m-border-primary)] bg-[#0d1f17] p-5 shadow-xl space-y-4">
              {/* Ad preview sub-card */}
              <div className="rounded-xl bg-white p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-6 items-center justify-center rounded bg-blue-600 text-white text-xs font-bold">f</span>
                  <span className="text-[10px] text-gray-500 font-medium">Sponsored</span>
                </div>
                <p className="text-sm font-bold text-gray-900">🔥 50% Off Sale — Shop Now!</p>
                <button className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-white">
                  Send WhatsApp message
                </button>
              </div>
              {/* Incoming chat bubbles */}
              <div className="space-y-2">
                {[
                  "Hi! I saw your ad…",
                  "What sizes are available?",
                  "Can I get the discount code?",
                ].map((msg) => (
                  <div key={msg} className="flex items-center justify-between gap-2 rounded-xl bg-white/10 p-2.5">
                    <span className="text-xs text-white/80">{msg}</span>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      New lead
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* Copy column — right (order-2) */}
          <div className="lg:order-2">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                Click-to-WhatsApp Ads
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Turn Facebook &amp; Instagram Ads into WhatsApp Conversations
              </h2>
              <ul className="space-y-3">
                {[
                  "Leads click your ad and land directly in WhatsApp",
                  "Automated reply waiting before they finish reading the ad",
                  "Full conversation history tied to the ad source",
                  "AI qualifies and routes the lead before your team sees it",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                Get Started →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Feature 7: Integrations & API ── */}
      <section className="bg-[var(--m-bg-primary)] px-8 sm:px-20 lg:px-32 py-20 lg:py-24 border-b border-[var(--m-border-primary)]">
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Copy column — left (order-1) */}
          <div className="lg:order-1">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                Integrations &amp; API
              </div>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-4xl md:text-[2.6rem]">
                Connect WhatsApp to Every Tool Your Business Already Uses
              </h2>
              <ul className="space-y-3">
                {[
                  "27+ native integrations: Shopify, Razorpay, Google Sheets, Calendly, and more",
                  "Full REST API and webhook support — connect any HTTP-capable system",
                  "Trigger WhatsApp messages from your CRM, payment gateway, or website",
                  "Developer-friendly docs with sandbox and live API keys",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-[var(--m-text-secondary)] leading-relaxed">
                    <Check className="mt-0.5 size-5 shrink-0 text-emerald-500" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
              <Link
                href="/integrations"
                className="inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] hover:border-emerald-500 hover:text-emerald-500 transition-colors"
              >
                View Integrations →
              </Link>
            </div>
          </div>
          {/* Visual column — right (order-2): Integrations Mockup */}
          <div className="lg:order-2 flex justify-center">
            <div className="w-full max-w-[460px] rounded-2xl border border-[var(--m-border-primary)] bg-[#0d1f17] p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-white">Connected Integrations</span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-400">27+ available</span>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4">
                {/* Shopify */}
                <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#162b1f] p-3 flex flex-col items-center gap-1.5">
                  <span className="text-2xl">🛍️</span>
                  <span className="text-[10px] font-semibold text-emerald-400">Shopify</span>
                </div>
                {/* Razorpay */}
                <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#162b1f] p-3 flex flex-col items-center gap-1.5">
                  <span className="text-2xl">💙</span>
                  <span className="text-[10px] font-semibold text-blue-400">Razorpay</span>
                </div>
                {/* Google Sheets */}
                <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#162b1f] p-3 flex flex-col items-center gap-1.5">
                  <span className="text-2xl">📊</span>
                  <span className="text-[10px] font-semibold text-green-400">Sheets</span>
                </div>
                {/* Calendly */}
                <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#162b1f] p-3 flex flex-col items-center gap-1.5">
                  <span className="text-2xl">📅</span>
                  <span className="text-[10px] font-semibold text-blue-300">Calendly</span>
                </div>
                {/* HubSpot */}
                <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#162b1f] p-3 flex flex-col items-center gap-1.5">
                  <span className="text-2xl">🧡</span>
                  <span className="text-[10px] font-semibold text-orange-400">HubSpot</span>
                </div>
                {/* Slack */}
                <div className="rounded-xl border border-[var(--m-border-primary)] bg-[#162b1f] p-3 flex flex-col items-center gap-1.5">
                  <span className="text-2xl">💬</span>
                  <span className="text-[10px] font-semibold text-purple-400">Slack</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Every feature, the same list as the Features menu ── */}
      <FeatureLinks title="All features" />

      {/* ── SECTION 9 — Final CTA ── */}
      <section
        className="relative overflow-x-clip px-8 sm:px-20 lg:px-32 py-20 lg:py-28"
        style={{ background: "linear-gradient(135deg, #062119 0%, #0a2e22 50%, #071915 100%)" }}
      >
        {/* Ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="h-[340px] w-[720px] rounded-full bg-emerald-500/[0.18] blur-[120px]" />
        </div>

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
          {/* Badge */}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34d399]/35 bg-[#10b981]/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6ee7b7]">
            <Sparkles className="size-3.5" />
            ⚡ All features included in every plan
          </span>

          {/* h2 */}
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-white">
            Everything You Need to Win on WhatsApp — In One Platform
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-[#cbd5e1] leading-relaxed max-w-2xl mx-auto">
            Start for free today. Connect your WhatsApp Business number, build your first AI agent, and send your first broadcast in under 30 minutes.
          </p>

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1">
            {["Official Meta Cloud API", "0% markup on Meta fees", "Live in under 30 minutes"].map((badge) => (
              <span key={badge} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d1fae5]">
                <CheckCircle2 className="size-3.5 text-[#34d399]" />
                {badge}
              </span>
            ))}
          </div>

          {/* CTA buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2 rounded-lg bg-[#00C975] px-7 py-3.5 text-sm font-bold text-white shadow-[0_6px_24px_rgba(0,201,117,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#00B368]"
            >
              Get Started Free
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <BookDemoTrigger className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/[0.08] px-7 py-3.5 text-sm font-bold text-white transition-all duration-300 hover:border-[#34d399]/60 hover:bg-white/[0.14]">
              Book a Demo
            </BookDemoTrigger>
          </div>

          {/* Fine print */}
          <p className="pt-2 inline-flex items-center justify-center gap-1.5 text-[11px] text-[#94a3b8]">
            <ShieldCheck className="size-3.5 text-[#34d399]" />
            No credit card required · Cancel anytime
          </p>
        </div>
      </section>
    </div>
  );
}
