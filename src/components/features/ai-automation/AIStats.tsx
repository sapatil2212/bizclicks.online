"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  MessageCircle,
  TrendingUp,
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
  label: string;
  description: string;
  icon: LucideIcon;
  cardClassName: string;
  iconClassName: string;
}

const STATS: StatCard[] = [
  {
    id: "response-time",
    target: 3,
    prefix: "<",
    suffix: "s",
    label: "Average AI Response Time",
    description:
      "AI responds to every customer query instantly — day or night, no queue, no wait.",
    icon: Zap,
    cardClassName:
      "bg-emerald-500/8 border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-emerald-500/10",
    iconClassName: "text-emerald-500",
  },
  {
    id: "lead-qualification",
    target: 87,
    suffix: "%",
    label: "Lead Qualification Rate",
    description:
      "AI scores and qualifies leads from WhatsApp chats before routing to your sales team.",
    icon: TrendingUp,
    cardClassName:
      "bg-sky-500/8 border-sky-500/20 hover:border-sky-500/50 hover:shadow-sky-500/10",
    iconClassName: "text-sky-600",
  },
  {
    id: "automation-rate",
    target: 73,
    suffix: "%",
    label: "Conversation Automation Rate",
    description:
      "Percentage of conversations fully resolved by AI without any human intervention needed.",
    icon: Bot,
    cardClassName:
      "bg-teal-500/8 border-teal-500/20 hover:border-teal-500/50 hover:shadow-teal-500/10",
    iconClassName: "text-teal-600",
  },
  {
    id: "conversion-multiplier",
    target: 5,
    suffix: "x",
    label: "Higher Conversion Rate",
    description:
      "AI-guided conversations convert leads 5x better than static broadcast-only campaigns.",
    icon: ArrowUp,
    cardClassName:
      "bg-amber-500/8 border-amber-500/20 hover:border-amber-500/50 hover:shadow-amber-500/10",
    iconClassName: "text-amber-600",
  },
];

type AgentId = "ai-agent" | "human-only" | "no-automation";

interface AgentBenchmark {
  id: AgentId;
  name: string;
  tagline: string;
  badge: string;
  responseTime: number;
  responseLabel: string;
  leadQualification: number;
  leadLabel: string;
  automationCoverage: number;
  automationLabel: string;
}

const AGENTS: AgentBenchmark[] = [
  {
    id: "ai-agent",
    name: "AI Agent",
    tagline: "24/7 automated WhatsApp AI · Zero wait time",
    badge: "Best Performance",
    responseTime: 97,
    responseLabel: "< 3 seconds",
    leadQualification: 87,
    leadLabel: "87%",
    automationCoverage: 73,
    automationLabel: "73%",
  },
  {
    id: "human-only",
    name: "Human-Only",
    tagline: "Fully manual agent responses · Business hours only",
    badge: "High Cost",
    responseTime: 20,
    responseLabel: "2–8 minutes",
    leadQualification: 55,
    leadLabel: "55%",
    automationCoverage: 5,
    automationLabel: "< 5%",
  },
  {
    id: "no-automation",
    name: "No Automation",
    tagline: "No auto-replies · Customers wait for a rep",
    badge: "Lowest ROI",
    responseTime: 5,
    responseLabel: "Hours / Never",
    leadQualification: 10,
    leadLabel: "~10%",
    automationCoverage: 0,
    automationLabel: "0%",
  },
];

const FEATURE_CARDS = [
  {
    id: "always-on",
    title: "Always-On Availability",
    desc: "AI agents work 24/7/365 — no shift changes, no sick days, no overtime costs. Human-Only and No-Automation lack this.",
    supported: ["ai-agent"] as AgentId[],
  },
  {
    id: "crm-sync",
    title: "Instant CRM Sync",
    desc: "Every AI conversation auto-tags, scores, and syncs to your CRM. Human-only teams rely on manual entry with frequent gaps.",
    supported: ["ai-agent"] as AgentId[],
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

export function AIStats() {
  const [visible, setVisible] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined"
  );
  const [activeAgent, setActiveAgent] = useState<AgentId>("ai-agent");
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

  const currentAgent = AGENTS.find((a) => a.id === activeAgent) ?? AGENTS[0];

  return (
    <section
      id="ai-stats"
      ref={sectionRef}
      className="relative bg-[var(--m-bg-mint)] py-20 lg:py-24 px-6 sm:px-10 lg:px-16 xl:px-24 border-b border-[var(--m-border-primary)]"
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Header Row */}
        <div className="grid items-end gap-6 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-500">
              Why AI Automation Wins
            </p>
            <h2 className="mt-3 text-2xl font-extrabold leading-[1.12] tracking-tight text-[var(--m-text-heading)] sm:text-3xl lg:text-4xl">
              Numbers That Prove AI-Powered Customer Engagement Works
            </h2>
          </div>

          <div className="flex flex-col items-start md:col-span-5 md:pl-4">
            <p className="text-sm leading-relaxed text-[var(--m-text-tertiary)]">
              Stop losing leads to slow response times and missed messages. AI agents deliver
              instant, consistent, and always-on engagement at a fraction of the cost.
            </p>
            <Link
              href="/signup"
              className="mt-4 inline-flex items-center gap-1.5 border-b-2 border-[var(--m-text-heading)] pb-1 text-xs font-bold uppercase tracking-[0.12em] text-[var(--m-text-heading)] transition-colors hover:border-emerald-500 hover:text-emerald-500"
            >
              <span>Deploy your AI agent</span>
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

        {/* Interactive Agent Benchmark — VS Layout */}
        <div className="mt-12 overflow-hidden rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] shadow-sm">
          {/* Header */}
          <div className="border-b border-[var(--m-border-primary)] px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-500">
                  Agent Benchmark
                </p>
                <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[var(--m-text-heading)]">
                  AI Agent vs Human Agent vs No Automation
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[var(--m-text-tertiary)]">
                  Select an agent type to compare response time, lead qualification rate, and automation coverage.
                </p>
              </div>

              {/* Agent Tabs */}
              <div
                role="tablist"
                aria-label="Agent comparison selector"
                className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-1 self-start"
              >
                {AGENTS.map((agent) => {
                  const active = agent.id === activeAgent;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveAgent(agent.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all duration-200",
                        active
                          ? "bg-[#00C975] text-[#ffffff] shadow-sm hover:bg-[#00B368]"
                          : "text-[var(--m-text-secondary)] hover:text-[var(--m-text-heading)]"
                      )}
                    >
                      {agent.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* VS Arena */}
          <div role="tabpanel" className="p-5 sm:p-8">
            {/* Agent identity row */}
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5">
                <span className={cn(
                  "grid size-9 place-items-center rounded-xl border",
                  currentAgent.id === "ai-agent"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                    : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-secondary)]"
                )}>
                  <Bot className="size-4.5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[var(--m-text-heading)]">
                    {currentAgent.name}
                  </p>
                  <p className="text-[11px] text-[var(--m-text-tertiary)]">{currentAgent.tagline}</p>
                </div>
              </div>
              <span className={cn(
                "ml-auto rounded-full px-3 py-1 text-[11px] font-bold",
                currentAgent.id === "ai-agent"
                  ? "bg-emerald-500/15 text-emerald-500"
                  : "bg-slate-500/10 text-slate-600"
              )}>
                {currentAgent.badge}
              </span>
            </div>

            {/* Metric Bars with VS dividers */}
            <div className="space-y-5">
              {[
                {
                  label: "Response Time (Speed)",
                  pct: currentAgent.responseTime,
                  text: currentAgent.responseLabel,
                  vsAi: 97, vsHuman: 20, vsNone: 5,
                  vsAiLabel: "< 3s", vsHumanLabel: "2–8m", vsNoneLabel: "Hours",
                },
                {
                  label: "Lead Qualification Rate",
                  pct: currentAgent.leadQualification,
                  text: currentAgent.leadLabel,
                  vsAi: 87, vsHuman: 55, vsNone: 10,
                  vsAiLabel: "87%", vsHumanLabel: "55%", vsNoneLabel: "~10%",
                },
                {
                  label: "Automation Coverage",
                  pct: currentAgent.automationCoverage,
                  text: currentAgent.automationLabel,
                  vsAi: 73, vsHuman: 5, vsNone: 0,
                  vsAiLabel: "73%", vsHumanLabel: "< 5%", vsNoneLabel: "0%",
                },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--m-text-secondary)]">{bar.label}</span>
                    <span className={cn(
                      "text-xs font-extrabold tabular-nums",
                      currentAgent.id === "ai-agent" ? "text-emerald-500" : "text-[var(--m-text-heading)]"
                    )}>
                      {bar.text}
                    </span>
                  </div>
                  {/* Main animated bar */}
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-[var(--m-bg-tertiary)]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-700 ease-out",
                        currentAgent.id === "ai-agent"
                          ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                          : currentAgent.id === "human-only"
                          ? "bg-blue-400"
                          : "bg-slate-400"
                      )}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                  {/* VS mini-comparison row */}
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[
                      { id: "ai-agent" as AgentId, label: "AI Agent", value: bar.vsAi, displayLabel: bar.vsAiLabel },
                      { id: "human-only" as AgentId, label: "Human", value: bar.vsHuman, displayLabel: bar.vsHumanLabel },
                      { id: "no-automation" as AgentId, label: "None", value: bar.vsNone, displayLabel: bar.vsNoneLabel },
                    ].map((mini, idx) => {
                      const isActive = mini.id === activeAgent;
                      const isWinner = mini.value === Math.max(bar.vsAi, bar.vsHuman, bar.vsNone);
                      return (
                        <div key={mini.id} className="relative">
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
                              {mini.displayLabel}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Feature cards at bottom */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FEATURE_CARDS.map((card) => {
                const supported = card.supported.includes(currentAgent.id);
                return (
                  <div
                    key={card.id}
                    className={cn(
                      "rounded-xl border p-4 transition-all duration-300",
                      currentAgent.id === "ai-agent"
                        ? "border-emerald-500/25 bg-emerald-500/5"
                        : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)]"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={cn(
                          "size-4 shrink-0",
                          supported ? "text-emerald-500" : "text-slate-400"
                        )}
                      />
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--m-text-heading)]">
                        {card.title}
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--m-text-secondary)]">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
