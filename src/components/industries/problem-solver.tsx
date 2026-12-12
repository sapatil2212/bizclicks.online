"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { WhatsAppChat, type ChatMessage } from "@/components/features/clinic/demos/kit";
import { cn } from "@/lib/utils";
import type { IndustryProblem, Visual } from "./industry-content";

/** Feature name and page for each problem, resolved on the server so icons and copy stay out of this bundle. */
export interface SolverProblem extends Omit<IndustryProblem, "feature"> {
  feature: { name: string; href?: string };
}

/** Pick a problem, see how it is solved. All sample data; nothing is sent anywhere. */
export function ProblemSolver({ problems, business }: { problems: SolverProblem[]; business: string }) {
  const [index, setIndex] = useState(0);
  const [runs, setRuns] = useState(0);
  const result = useRef<HTMLDivElement>(null);
  const p = problems[index];

  const choose = (i: number) => {
    setIndex(i);
    setRuns((n) => n + 1);
    // On phones the answer sits below the list; bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => result.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }));
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_24px_60px_-20px_rgba(6,78,59,0.25)] lg:grid lg:grid-cols-[290px_1fr]">
      <div className="border-b border-slate-200 bg-slate-50/70 p-4 lg:border-b-0 lg:border-r lg:p-5">
        <h2 className="mb-3 text-[13px] font-semibold text-[var(--m-text-heading)]">Which of these sounds familiar?</h2>
        <ul className="grid gap-2">
          {problems.map((x, i) => (
            <li key={x.name}>
              <button
                type="button"
                aria-pressed={i === index}
                onClick={() => choose(i)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-[13px] font-semibold leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600",
                  i === index ? "border-emerald-600 bg-emerald-600 !text-white" : "border-slate-200 bg-white text-[var(--m-text-secondary)] hover:border-emerald-400"
                )}
              >
                {x.name}
                <ArrowRight className={cn("size-3.5 shrink-0", i !== index && "opacity-40")} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div ref={result} className="grid scroll-mt-20 gap-5 p-4 sm:p-6 md:grid-cols-2">
        <div className="flex flex-col gap-5" aria-live="polite">
          <div>
            <h3 className="flex items-center gap-2 text-[13px] font-semibold text-rose-700">
              <XCircle className="size-4" aria-hidden /> The problem
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--m-text-secondary)]">{p.today}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4">
            <h3 className="flex items-center gap-2 text-[13px] font-semibold text-emerald-800">
              <CheckCircle2 className="size-4" aria-hidden /> How ChatNexGen solves it
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--m-text-heading)]">{p.solution}</p>
            {p.feature.href ? (
              <Link href={p.feature.href} className="group mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700 hover:underline">
                See {p.feature.name} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            ) : (
              <p className="mt-3 text-[13px] font-semibold text-emerald-700">Feature: {p.feature.name}</p>
            )}
          </div>
        </div>
        <div>
          <VisualPanel key={`${index}-${runs}`} visual={p.visual} business={business} onReplay={() => setRuns((n) => n + 1)} />
        </div>
      </div>
    </div>
  );
}

function VisualPanel({ visual, business, onReplay }: { visual: Visual; business: string; onReplay: () => void }) {
  return (
    <>
      {visual.kind === "chat" ? <ChatPlayer lines={visual.lines} business={business} /> : <ListPanel visual={visual} />}
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--m-text-tertiary)]">
        <span>Example with sample data</span>
        {visual.kind === "chat" && (
          <button type="button" onClick={onReplay} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold text-[var(--m-text-secondary)] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600">
            <RotateCcw className="size-3" aria-hidden /> Play again
          </button>
        )}
      </div>
    </>
  );
}

function ChatPlayer({ lines, business }: { lines: Extract<Visual, { kind: "chat" }>["lines"]; business: string }) {
  const [shown, setShown] = useState(1);

  useEffect(() => {
    if (shown >= lines.length) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setShown((n) => n + 1), calm ? 0 : lines[shown][0] === "b" ? 1400 : 900);
    return () => clearTimeout(t);
  }, [shown, lines]);

  const messages: ChatMessage[] = lines.slice(0, shown).map(([who, text], i) => ({ id: String(i), from: who === "c" ? "patient" : who === "b" ? "clinic" : "note", text }));
  return <WhatsAppChat name={business} messages={messages} typing={lines[shown]?.[0] === "b"} className="h-[320px]" />;
}

function ListPanel({ visual }: { visual: Extract<Visual, { kind: "list" }> }) {
  return (
    <div className="rounded-xl border border-slate-200">
      <p className="border-b border-slate-200 px-4 py-3 text-[13px] font-semibold text-[var(--m-text-heading)]">{visual.title}</p>
      <ul className="divide-y divide-slate-100">
        {visual.rows.map((r, i) => (
          <li
            key={r.name}
            style={{ animationDelay: `${i * 120}ms` }}
            className="flex items-center justify-between gap-3 px-4 py-3.5 duration-300 animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:backwards] motion-reduce:animate-none"
          >
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-[var(--m-text-heading)]">{r.name}</span>
              <span className="block text-[12px] text-[var(--m-text-tertiary)]">{r.detail}</span>
            </span>
            <span className={cn("shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold", r.tone === "good" ? "bg-emerald-100 text-emerald-800" : r.tone === "warn" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700")}>{r.tag}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
