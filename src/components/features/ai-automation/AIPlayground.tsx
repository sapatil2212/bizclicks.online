"use client";

import { useState } from "react";
import {
  Activity,
  Brain,
  CheckCircle2,
  FileCheck2,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PersonaId = "support" | "qualifier" | "booker";

interface Persona {
  id: PersonaId;
  label: string;
  shortLabel: string;
  systemPrompt: string;
  capabilities: string[];
}

const PERSONAS: Persona[] = [
  {
    id: "support",
    label: "Customer Support",
    shortLabel: "Support Agent",
    systemPrompt:
      "You are a friendly customer support agent for ChatNexGen. Answer product questions, troubleshoot issues, and escalate to a human if the customer is upset or the issue is unresolved after 2 attempts. Always maintain a helpful, professional tone.",
    capabilities: [
      "Answers FAQs and product queries instantly",
      "Troubleshoots common issues with guided steps",
      "Escalates complex issues to human agents with full context",
    ],
  },
  {
    id: "qualifier",
    label: "Lead Qualifier",
    shortLabel: "Lead Qualifier",
    systemPrompt:
      "You are a lead qualification agent. During the conversation, determine: (1) Company size, (2) Monthly message volume, (3) Current CRM used, (4) Decision timeline. Score leads 1-100 based on fit. Tag as High/Medium/Low value and route High leads to sales immediately.",
    capabilities: [
      "Scores leads by intent, budget & timeline automatically",
      "Tags contacts as High/Medium/Low value in real time",
      "Routes qualified leads to sales team with conversation summary",
    ],
  },
  {
    id: "booker",
    label: "Appointment Booker",
    shortLabel: "Appt. Booker",
    systemPrompt:
      "You are an appointment scheduling agent. Collect: (1) Customer name, (2) Preferred date and time, (3) Service type, (4) Contact number. Confirm available slots and send a WhatsApp confirmation message with calendar details once booked.",
    capabilities: [
      "Collects booking details conversationally via WhatsApp",
      "Checks availability and confirms slots instantly",
      "Sends WhatsApp confirmation with calendar invite link",
    ],
  },
];

const AI_SAFETY_PILLARS = [
  {
    icon: Brain,
    title: "Confidence Threshold",
    desc: "AI only responds when confidence > 70%; below that it escalates to human.",
  },
  {
    icon: Shield,
    title: "Hallucination Guard",
    desc: "Responses grounded in your knowledge base — no fabricated answers.",
  },
  {
    icon: UserCheck,
    title: "Opt-out Respect",
    desc: "Instant STOP handling — AI never messages opted-out contacts.",
  },
  {
    icon: FileCheck2,
    title: "Audit Trail",
    desc: "Every AI decision logged with reasoning for compliance review.",
  },
] as const;

export function AIPlayground() {
  const [activePersona, setActivePersona] = useState<PersonaId>("support");
  const currentPersona = PERSONAS.find((p) => p.id === activePersona) ?? PERSONAS[0];

  return (
    <section
      id="ai-playground"
      className="relative overflow-x-clip bg-[var(--m-bg-mint)] border-b border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto space-y-12">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-500">
            <Sparkles className="size-3.5" />
            Live AI Playground
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            Customize Your AI Agent Behavior
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--m-text-tertiary)] leading-relaxed">
            Select a persona to preview the system prompt and capabilities. Each agent persona is
            pre-configured and ready to deploy on your WhatsApp Business number.
          </p>
        </div>

        {/* Persona Tab Selector */}
        <div className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--m-border-primary)] pb-5">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[var(--m-text-heading)]">
                AI Agent Persona Explorer
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[var(--m-text-tertiary)]">
                Click a persona to inspect its system prompt and what it does.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-500">
              <span className="size-2 rounded-full bg-emerald-500" />
              Ready to Deploy
            </span>
          </div>

          {/* 3-col Persona Stepper */}
          <div
            role="tablist"
            aria-label="AI agent personas"
            className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
          >
            {PERSONAS.map((persona) => {
              const active = persona.id === activePersona;
              return (
                <button
                  key={persona.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePersona(persona.id)}
                  className={cn(
                    "relative rounded-xl border p-3.5 text-left transition-all",
                    active
                      ? "border-[#00C975] bg-[#00C975] text-[#ffffff] shadow-md hover:bg-[#00B368]"
                      : "border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] text-[var(--m-text-heading)] hover:border-emerald-500/35"
                  )}
                >
                  <p
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-wider",
                      active ? "text-[#ecfdf5]" : "text-slate-600"
                    )}
                  >
                    {persona.shortLabel}
                  </p>
                  <p className="mt-1 text-sm font-extrabold">{persona.label}</p>
                </button>
              );
            })}
          </div>

          {/* 2-panel Detail Card */}
          <div
            role="tabpanel"
            className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-5"
          >
            {/* Left — System Prompt */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                System Prompt Instructions
              </p>
              <div className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-4 font-mono text-xs leading-relaxed text-[var(--m-text-secondary)] min-h-[120px]">
                {currentPersona.systemPrompt}
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-slate-500">Auto-saves to agent memory</span>
                <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                  ACTIVE
                </span>
              </div>
            </div>

            {/* Right — Capabilities */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                What This Agent Does
              </p>
              <ul className="space-y-2.5">
                {currentPersona.capabilities.map((cap) => (
                  <li key={cap} className="flex items-start gap-2.5 text-sm text-[var(--m-text-secondary)]">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* 4 AI Safety Pillars */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Official AI Agent Card */}
            <div className="rounded-2xl border-2 border-emerald-500/40 bg-[var(--m-bg-secondary)] p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--m-text-heading)]">
                  <ShieldCheck className="size-5 text-emerald-500" />
                  Official Meta Cloud API
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                  ChatNexGen
                </span>
              </div>
              <ul className="space-y-2.5 text-xs text-[var(--m-text-secondary)]">
                {[
                  "Zero ban risk — AI messages via official Meta API",
                  "Confidence-gated responses prevent hallucinations",
                  "Instant STOP opt-out handling built in",
                  "Every AI action logged for full audit trail",
                  "0% markup on official Meta conversation rates",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* AI Safety Stats Card */}
            <div className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--m-text-heading)]">
                  <Activity className="size-5 text-sky-500" />
                  AI Safety Metrics
                </span>
                <span className="rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[10px] font-bold text-sky-600">
                  Built-in
                </span>
              </div>
              <ul className="space-y-2.5 text-xs text-[var(--m-text-tertiary)]">
                {[
                  "70% confidence threshold before every reply",
                  "Knowledge base grounding on every response",
                  "Automatic escalation on low-confidence queries",
                  "Opt-out signals honored in under 1 second",
                  "Full reasoning log per AI decision stored",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4 AI Safety Pillar Cards */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {AI_SAFETY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-4 flex flex-col justify-between"
                >
                  <div>
                    <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500 mb-3">
                      <Icon className="size-4" />
                    </span>
                    <h4 className="text-xs font-extrabold text-[var(--m-text-heading)]">
                      {pillar.title}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {pillar.desc}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                    Built-in safeguard
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
