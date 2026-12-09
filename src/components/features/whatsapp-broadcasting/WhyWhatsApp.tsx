"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  MousePointerClick,
  Smartphone,
  TrendingUp,
  Users,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCard {
  id: string;
  target: number;
  decimals?: number;
  prefix?: string;
  suffix: string;
  displayRange?: string;
  label: string;
  description: string;
  icon: LucideIcon;
  cardClassName: string;
  iconClassName: string;
}

const STATS: StatCard[] = [
  {
    id: "open-rate",
    target: 98,
    suffix: "%",
    label: "Average Open Rate",
    description:
      "Messages arrive in the app customers check dozens of times a day — never buried in spam or promo tabs.",
    icon: MessageCircle,
    cardClassName:
      "bg-emerald-500/8 border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-emerald-500/10",
    iconClassName: "text-emerald-500",
  },
  {
    id: "ctr",
    target: 60,
    prefix: "45–",
    suffix: "%",
    label: "Click-Through Rate",
    description:
      "Interactive Quick Replies and tracked CTA buttons turn passive announcements into instant buyer actions.",
    icon: MousePointerClick,
    cardClassName:
      "bg-sky-500/8 border-sky-500/20 hover:border-sky-500/50 hover:shadow-sky-500/10",
    iconClassName: "text-sky-600",
  },
  {
    id: "users",
    target: 2.6,
    decimals: 1,
    suffix: "B+",
    label: "Active Users Worldwide",
    description:
      "Reach customers globally where they already chat with family and brands — zero extra app downloads.",
    icon: Users,
    cardClassName:
      "bg-teal-500/8 border-teal-500/20 hover:border-teal-500/50 hover:shadow-teal-500/10",
    iconClassName: "text-teal-600",
  },
  {
    id: "conversion",
    target: 5,
    suffix: "x",
    label: "Higher Conversion vs Email",
    description:
      "Two-way conversations let leads ask questions and check out directly inside the same chat thread.",
    icon: TrendingUp,
    cardClassName:
      "bg-amber-500/8 border-amber-500/20 hover:border-amber-500/50 hover:shadow-amber-500/10",
    iconClassName: "text-amber-600",
  },
];

type ChannelId = "whatsapp" | "email" | "sms";

interface ChannelBenchmark {
  id: ChannelId;
  name: string;
  tagline: string;
  icon: LucideIcon;
  openRate: number;
  openLabel: string;
  ctr: number;
  ctrLabel: string;
  replyRate: number;
  replyLabel: string;
  richMedia: boolean;
  richMediaDetail: string;
  twoWayChat: string;
  badge: string;
}

const CHANNELS: ChannelBenchmark[] = [
  {
    id: "whatsapp",
    name: "WhatsApp Broadcast",
    tagline: "Official Meta Cloud API · Verified Green Experience",
    icon: MessageCircle,
    openRate: 98,
    openLabel: "98%",
    ctr: 52,
    ctrLabel: "45–60%",
    replyRate: 42,
    replyLabel: "35–48%",
    richMedia: true,
    richMediaDetail: "Images, Video, PDFs, Carousels & Quick Reply Buttons",
    twoWayChat: "Instant 1:1 replies routed directly to Shared Team Inbox & AI",
    badge: "Best ROI",
  },
  {
    id: "email",
    name: "Email Campaigns",
    tagline: "Traditional inbox newsletters & promotional blasts",
    icon: Mail,
    openRate: 21,
    openLabel: "18–22%",
    ctr: 3,
    ctrLabel: "2–4%",
    replyRate: 2,
    replyLabel: "< 2%",
    richMedia: true,
    richMediaDetail: "HTML layouts (often clipped or filtered to Promotions/Spam)",
    twoWayChat: "Slow threaded replies; often sent from no-reply addresses",
    badge: "Low Visibility",
  },
  {
    id: "sms",
    name: "SMS Blast",
    tagline: "160-character carrier text messaging",
    icon: Smartphone,
    openRate: 82,
    openLabel: "75–85%",
    ctr: 8,
    ctrLabel: "6–9%",
    replyRate: 4,
    replyLabel: "< 5%",
    richMedia: false,
    richMediaDetail: "Plain text only — no carousels, buttons, or verified brand badge",
    twoWayChat: "Limited two-way context; frequent carrier filtering",
    badge: "No Rich Media",
  },
];

function AnimatedStatValue({
  target,
  decimals = 0,
  start,
}: {
  target: number;
  decimals?: number;
  start: boolean;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!start) return;
    let frame = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startedAt = performance.now();
    const duration = reduced ? 0 : 900;
    const tick = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = target * eased;
      setDisplay(decimals > 0 ? Number(val.toFixed(decimals)) : Math.round(val));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, target, decimals]);

  return (
    <span className="tabular-nums">
      {decimals > 0 ? display.toFixed(decimals) : display}
    </span>
  );
}

export function WhyWhatsApp() {
  const [visible, setVisible] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined"
  );
  const [activeChannel, setActiveChannel] = useState<ChannelId>("whatsapp");
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const currentChannel = CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0];

  return (
    <section
      id="why-whatsapp"
      ref={sectionRef}
      className="relative bg-[var(--m-bg-mint)] py-20 lg:py-24 px-6 sm:px-10 lg:px-16 xl:px-24 border-b border-[var(--m-border-primary)]"
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Header Row */}
        <div className="grid items-end gap-6 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-500">
              Why WhatsApp Marketing Wins
            </p>
            <h2 className="mt-3 text-2xl font-extrabold leading-[1.12] tracking-tight text-[var(--m-text-heading)] sm:text-3xl lg:text-4xl">
              Reach Customers Where They Already Open Every Message
            </h2>
          </div>

          <div className="flex flex-col items-start md:col-span-5 md:pl-4">
            <p className="text-sm leading-relaxed text-[var(--m-text-tertiary)]">
              Stop losing high-intent buyers to unread promo tabs and ignored SMS links. WhatsApp
              delivers instant visibility and interactive two-way engagement.
            </p>
            <Link
              href="/signup"
              className="mt-4 inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--m-text-heading)] transition-colors hover:border-emerald-500 hover:text-emerald-500"
            >
              <span>Launch your first campaign</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* 4 Animated Stat Cards */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {STATS.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.id}
                className={cn(
                  "group flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
                  stat.cardClassName
                )}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-baseline text-3xl font-extrabold tracking-tight text-[var(--m-text-heading)] sm:text-4xl">
                      {stat.prefix && (
                        <span className="mr-0.5 text-2xl font-extrabold sm:text-3xl">
                          {stat.prefix}
                        </span>
                      )}
                      <AnimatedStatValue
                        target={stat.target}
                        decimals={stat.decimals}
                        start={visible}
                      />
                      <span className="ml-0.5 text-xl font-bold opacity-85 sm:text-2xl">
                        {stat.suffix}
                      </span>
                    </p>
                    <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {stat.label}
                    </p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] transition-transform duration-300 group-hover:scale-105">
                    <Icon className={cn("size-5", stat.iconClassName)} />
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--m-text-secondary)] sm:text-[13px]">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Interactive Channel Benchmark — VS Layout */}
        <div className="mt-12 overflow-hidden rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] shadow-sm">
          {/* Header */}
          <div className="border-b border-[var(--m-border-primary)] px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-500">
                  Channel Benchmark
                </p>
                <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[var(--m-text-heading)]">
                  WhatsApp vs Email vs SMS
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[var(--m-text-tertiary)]">
                  Select a channel to compare open rate, click-through rate, reply velocity, and rich media capabilities.
                </p>
              </div>

              {/* Channel Tabs */}
              <div
                role="tablist"
                aria-label="Channel comparison selector"
                className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-1 self-start"
              >
                {CHANNELS.map((ch) => {
                  const Icon = ch.icon;
                  const active = ch.id === activeChannel;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveChannel(ch.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all duration-200",
                        active
                          ? "bg-[#00C975] text-[#ffffff] shadow-sm hover:bg-[#00B368]"
                          : "text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]"
                      )}
                    >
                      <Icon className="size-3.5" />
                      {ch.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* VS Arena */}
          <div role="tabpanel" className="p-5 sm:p-8">
            {/* Channel identity row */}
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5">
                {(() => {
                  const Icon = currentChannel.icon;
                  return (
                    <span className={cn(
                      "grid size-9 place-items-center rounded-xl border",
                      currentChannel.id === "whatsapp"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                        : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-secondary)]"
                    )}>
                      <Icon className="size-4.5" />
                    </span>
                  );
                })()}
                <div>
                  <p className="text-sm font-extrabold text-[var(--m-text-heading)]">
                    {currentChannel.name}
                  </p>
                  <p className="text-[11px] text-[var(--m-text-tertiary)]">{currentChannel.tagline}</p>
                </div>
              </div>
              <span className={cn(
                "ml-auto rounded-full px-3 py-1 text-[11px] font-bold",
                currentChannel.id === "whatsapp"
                  ? "bg-emerald-500/15 text-emerald-500"
                  : "bg-slate-500/10 text-slate-600"
              )}>
                {currentChannel.badge}
              </span>
            </div>

            {/* Metric Bars with VS dividers */}
            <div className="space-y-5">
              {[
                { label: "Open Rate", pct: currentChannel.openRate, text: currentChannel.openLabel, vsWhatsapp: 98, vsEmail: 21, vsSms: 82 },
                { label: "Click-Through Rate (CTR)", pct: currentChannel.ctr, text: currentChannel.ctrLabel, vsWhatsapp: 52, vsEmail: 3, vsSms: 8 },
                { label: "Customer Reply Rate", pct: currentChannel.replyRate, text: currentChannel.replyLabel, vsWhatsapp: 42, vsEmail: 2, vsSms: 4 },
              ].map((bar) => {
                // Animate bar on channel change with CSS transition
                return (
                  <div key={bar.label}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--m-text-secondary)]">{bar.label}</span>
                      <span className={cn(
                        "text-xs font-extrabold tabular-nums",
                        currentChannel.id === "whatsapp" ? "text-emerald-500" : "text-[var(--m-text-heading)]"
                      )}>
                        {bar.text}
                      </span>
                    </div>
                    {/* Main animated bar */}
                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-[var(--m-bg-tertiary)]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-700 ease-out",
                          currentChannel.id === "whatsapp"
                            ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                            : currentChannel.id === "email"
                            ? "bg-blue-400"
                            : "bg-amber-400"
                        )}
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                    {/* VS mini-comparison row */}
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {[
                        { id: "whatsapp" as ChannelId, label: "WA", value: bar.vsWhatsapp, suffix: "%" },
                        { id: "email" as ChannelId, label: "Email", value: bar.vsEmail, suffix: "%" },
                        { id: "sms" as ChannelId, label: "SMS", value: bar.vsSms, suffix: "%" },
                      ].map((mini, idx) => {
                        const isActive = mini.id === activeChannel;
                        const isWinner = mini.value === Math.max(bar.vsWhatsapp, bar.vsEmail, bar.vsSms);
                        return (
                          <div key={mini.id} className="relative">
                            {/* VS divider between columns */}
                            {idx > 0 && (
                              <div className="absolute -left-1 top-1/2 -translate-y-1/2 flex flex-col items-center">
                                <Zap className="size-2.5 text-[var(--m-text-tertiary)]" />
                              </div>
                            )}
                            <div
                              className={cn(
                                "rounded-lg border px-2 py-1.5 text-center transition-all duration-200",
                                isActive
                                  ? "border-emerald-500/30 bg-emerald-500/8"
                                  : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]"
                              )}
                            >
                              <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--m-text-tertiary)]">
                                {mini.label}
                                {isWinner && !isActive && (
                                  <span className="ml-1 text-amber-500">↑</span>
                                )}
                              </p>
                              <p className={cn(
                                "text-xs font-extrabold tabular-nums",
                                isActive
                                  ? "text-emerald-500"
                                  : isWinner
                                  ? "text-emerald-500"
                                  : "text-[var(--m-text-secondary)]"
                              )}>
                                {mini.value}{mini.suffix}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rich Media & Conversation cards */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={cn(
                "rounded-xl border p-4 transition-all duration-300",
                currentChannel.id === "whatsapp"
                  ? "border-emerald-500/25 bg-emerald-500/5"
                  : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]"
              )}>
                <div className="flex items-center gap-2">
                  {currentChannel.richMedia ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="size-4 shrink-0 text-rose-500" />
                  )}
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--m-text-heading)]">
                    Rich Media & Interactive Buttons
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--m-text-secondary)]">
                  {currentChannel.richMediaDetail}
                </p>
              </div>

              <div className={cn(
                "rounded-xl border p-4 transition-all duration-300",
                currentChannel.id === "whatsapp"
                  ? "border-emerald-500/25 bg-emerald-500/5"
                  : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]"
              )}>
                <div className="flex items-center gap-2">
                  <MessageCircle className={cn(
                    "size-4 shrink-0",
                    currentChannel.id === "whatsapp" ? "text-emerald-500" : "text-[var(--m-text-tertiary)]"
                  )} />
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--m-text-heading)]">
                    Two-Way Conversation Flow
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--m-text-secondary)]">
                  {currentChannel.twoWayChat}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
