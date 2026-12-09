"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  Bot,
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
    target: 1,
    prefix: "<",
    suffix: "s",
    label: "AI Response Time",
    description:
      "AI responds to every customer instantly — day or night, no queue, no wait times. While humans take 2–8 minutes, AI replies in under 1 second.",
    icon: Zap,
    cardClassName:
      "bg-emerald-500/8 border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-emerald-500/10",
    iconClassName: "text-emerald-500",
  },
  {
    id: "automation-rate",
    target: 73,
    suffix: "%",
    label: "Conversations Automated",
    description:
      "Percentage of customer queries fully resolved by AI without human intervention, freeing your team for complex, high-value tasks.",
    icon: TrendingUp,
    cardClassName:
      "bg-sky-500/8 border-sky-500/20 hover:border-sky-500/50 hover:shadow-sky-500/10",
    iconClassName: "text-sky-600",
  },
  {
    id: "languages",
    target: 50,
    suffix: "+",
    label: "Languages Supported",
    description:
      "Auto-detects and responds in the customer's language. Supports text, voice, image and video — across Hindi, Arabic, Spanish, French and 46 more.",
    icon: Bot,
    cardClassName:
      "bg-teal-500/8 border-teal-500/20 hover:border-teal-500/50 hover:shadow-teal-500/10",
    iconClassName: "text-teal-600",
  },
  {
    id: "businesses",
    target: 2.5,
    decimals: 1,
    suffix: "L+",
    label: "Businesses Trust ChatNexGen",
    description:
      "Trusted by businesses across healthcare, finance, e-commerce, travel and more to run their WhatsApp AI agents on the official Meta Cloud API.",
    icon: ArrowUp,
    cardClassName:
      "bg-amber-500/8 border-amber-500/20 hover:border-amber-500/50 hover:shadow-amber-500/10",
    iconClassName: "text-amber-600",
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
              What is an AI WhatsApp Chatbot?
            </p>
            <h2 className="mt-3 text-2xl font-extrabold leading-[1.12] tracking-tight text-[var(--m-text-heading)] sm:text-3xl lg:text-4xl">
              An AI Agent Available 24/7 — Providing Human-Like Support Without the Wait
            </h2>
          </div>

          <div className="flex flex-col items-start md:col-span-5 md:pl-4">
            <p className="text-sm leading-relaxed text-[var(--m-text-tertiary)]">
              Unlike basic chatbots with scripted responses, ChatNexGen's AI Chatbot uses
              artificial intelligence and machine learning to understand your customers' needs,
              respond intelligently, and deliver personalized, engaging experiences.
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
      </div>
    </section>
  );
}
