"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, CheckCircle2, XCircle, type LucideIcon } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { cn } from "@/lib/utils";

/*
 * Building blocks for feature pages, following /whatsapp-broadcast: a light
 * mint hero with a grid, centred section headers with a small green label,
 * a feature explorer with working demos, a dark closing card (FinalCTA) and a
 * searchable FAQ (BroadcastingFAQ). Each page's sections file is a client
 * component that passes its icons and demos in here.
 */

export const GUTTER = "px-6 sm:px-10 lg:px-16 xl:px-24";

export function SectionHeader({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">{eyebrow}</p>
      <h2 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] sm:text-3xl xl:text-4xl">{title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-[var(--m-text-tertiary)] sm:text-base">{text}</p>
    </div>
  );
}

/* ── Hero ───────────────────────────────────────────────────────────── */

export function FeatureHero({ eyebrow, title, accent, text, trust, visual }: { eyebrow: string; title: string; accent: string; text: string; trust: readonly string[]; visual: ReactNode }) {
  return (
    <section className="feature-hero-bg relative -mt-16 overflow-x-clip border-b border-[var(--m-border-primary)] px-8 pb-0 pt-28 sm:px-20 sm:pt-[120px] lg:px-32 lg:pt-32">
      <style>{`
        .feature-hero-bg { background: linear-gradient(135deg, #07120e 0%, #0a1b14 100%); }
        [data-mtheme="light"] .feature-hero-bg { background: linear-gradient(135deg, #f8fdfa 0%, #eef9f3 100%); }
      `}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--m-grid-stroke)_1px,transparent_1px),linear-gradient(to_bottom,var(--m-grid-stroke)_1px,transparent_1px)] bg-[size:16px_16px] opacity-60 [mask-image:radial-gradient(circle_at_75%_42%,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.4)_18%,transparent_40%)] [-webkit-mask-image:radial-gradient(circle_at_75%_42%,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.4)_18%,transparent_40%)]"
      />
      <div className="relative z-10 mx-auto max-w-[1360px]">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
          <div className="flex flex-col items-start pb-8 sm:pb-10 lg:pb-14">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold text-emerald-600">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              {eyebrow}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--m-text-heading)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              {title} <span className="text-emerald-500">{accent}</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--m-text-tertiary)]">{text}</p>
            <div className="mt-5 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
              <Link href="/signup" className="group inline-flex items-center justify-center gap-2 rounded-lg bg-[#00C975] px-5 py-2.5 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:-translate-y-px hover:bg-[#00B368]">
                Get Started
                <ArrowRight className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
              </Link>
              <BookDemoTrigger className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--m-border-secondary)] bg-[var(--m-bg-secondary)] px-5 py-2.5 text-xs font-semibold text-[var(--m-text-heading)] shadow-sm transition-all duration-300 hover:border-emerald-500/50 hover:text-emerald-500">
                Book a Demo
              </BookDemoTrigger>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[10px] font-medium sm:text-[11px]">
              {trust.map((p) => (
                <span key={p} className="flex items-center gap-1.5 text-[var(--m-text-secondary)]">
                  <Check className="size-4 stroke-[3] text-emerald-500" />
                  {p}
                </span>
              ))}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[640px] self-end lg:max-w-none">{visual}</div>
        </div>
      </div>
    </section>
  );
}

/** A window-style frame that sits flush on the hero's bottom edge. */
export function HeroWindow({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-t-2xl border border-b-0 border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] shadow-[0_-10px_60px_rgba(0,201,117,0.12)]">
      <div className="flex items-center gap-1.5 border-b border-[var(--m-border-primary)] px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-rose-400" aria-hidden />
        <span className="size-2.5 rounded-full bg-amber-400" aria-hidden />
        <span className="size-2.5 rounded-full bg-emerald-400" aria-hidden />
        <span className="ml-3 truncate text-[11px] font-semibold text-[var(--m-text-tertiary)]">{title}</span>
        {aside && <span className="ml-auto">{aside}</span>}
      </div>
      {children}
    </div>
  );
}

/* ── Before and after ───────────────────────────────────────────────── */

export function BeforeAfter({ eyebrow, title, text, before, after, rows }: { eyebrow: string; title: string; text: string; before: string; after: string; rows: { before: string; after: string; icon: LucideIcon }[] }) {
  return (
    <section className={cn("border-b border-[var(--m-border-primary)] bg-[var(--m-bg-mint)] py-20 lg:py-24", GUTTER)}>
      <div className="mx-auto max-w-[1360px]">
        <SectionHeader eyebrow={eyebrow} title={title} text={text} />
        <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
          <div className="hidden grid-cols-[1fr_1fr] border-b border-[var(--m-border-primary)] text-xs font-bold uppercase tracking-wider md:grid">
            <p className="flex items-center gap-2 px-6 py-3.5 text-rose-600"><XCircle className="size-4" aria-hidden /> {before}</p>
            <p className="flex items-center gap-2 border-l border-[var(--m-border-primary)] bg-emerald-500/5 px-6 py-3.5 text-emerald-700"><CheckCircle2 className="size-4" aria-hidden /> {after}</p>
          </div>
          <ul className="divide-y divide-[var(--m-border-primary)]">
            {rows.map((row) => (
              <li key={row.after} className="grid md:grid-cols-[1fr_1fr]">
                <p className="flex items-start gap-3 px-6 py-4 text-sm leading-relaxed text-[var(--m-text-tertiary)]">
                  <XCircle className="mt-0.5 size-4 shrink-0 text-rose-500 md:hidden" aria-hidden />
                  {row.before}
                </p>
                <p className="flex items-start gap-3 bg-emerald-500/5 px-6 py-4 text-sm font-medium leading-relaxed text-[var(--m-text-heading)] md:border-l md:border-[var(--m-border-primary)]">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#00C975] text-[#ffffff]" aria-hidden>
                    <row.icon className="size-3.5" />
                  </span>
                  {row.after}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ── Feature explorer ───────────────────────────────────────────────── */

export interface ExplorerItem {
  id: string;
  title: string;
  shortTitle: string;
  desc: string;
  highlight: string;
  icon: LucideIcon;
  demo: ComponentType;
}

export function FeatureExplorer({ eyebrow = "Interactive Feature Explorer", title, text = "Try each feature yourself. Pick one below and use the working demo.", label, items }: { eyebrow?: string; title: string; text?: string; label: string; items: ExplorerItem[] }) {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState(items[0].id);
  const idx = Math.max(0, items.findIndex((f) => f.id === activeId));
  const active = items[idx];
  const Demo = active.demo;
  const num = (i: number) => String(i + 1).padStart(2, "0");
  const go = (step: number) => setActiveId(items[(idx + step + items.length) % items.length].id);

  return (
    <section id="features-workbench" className={cn("relative overflow-x-clip border-b border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] py-20 lg:py-24", GUTTER)}>
      <div className="mx-auto max-w-[1360px]">
        <SectionHeader eyebrow={eyebrow} title={title} text={text} />

        <div role="tablist" aria-label={label} className="scrollbar-hover mb-5 flex items-center gap-2 overflow-x-auto pb-3 lg:hidden">
          {items.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={f.id === active.id}
              onClick={() => setActiveId(f.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all",
                f.id === active.id ? "border-emerald-700 bg-[#00C975] text-[#ffffff] shadow-xs" : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]"
              )}
            >
              <f.icon className="size-3.5" />
              {f.shortTitle}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.88fr_1.12fr] lg:items-stretch lg:gap-8">
          <div role="tablist" aria-label={label} aria-orientation="vertical" className="hidden h-full flex-col justify-between gap-2.5 lg:flex">
            {items.map((f, i) => {
              const on = f.id === active.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActiveId(f.id)}
                  className={cn(
                    "group flex flex-1 items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all",
                    on ? "border-emerald-500 bg-[var(--m-bg-secondary)] shadow-[0_10px_30px_rgba(0,201,117,0.10)]" : "border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)]/60 hover:border-emerald-500/40 hover:bg-[var(--m-bg-secondary)]"
                  )}
                >
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl transition-colors", on ? "bg-[#00C975] text-[#ffffff]" : "bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500/15")}>
                    <f.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-extrabold text-[var(--m-text-heading)]">{f.title}</span>
                      <span className="text-[10px] font-bold text-slate-600">{num(i)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-600">{f.highlight}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div role="tabpanel" aria-label={active.title} className="flex h-full min-w-0 flex-col rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-5 shadow-[0_20px_50px_rgba(15,23,42,0.06)] sm:p-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduced ? 0 : -6 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
                className="flex flex-1 flex-col justify-between gap-5"
              >
                <div className="shrink-0 border-b border-[var(--m-border-primary)] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                      Feature {num(idx)} · Try it
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">{active.highlight}</span>
                  </div>
                  <h3 className="mt-3 text-xl font-extrabold text-[var(--m-text-heading)] sm:text-2xl">{active.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--m-text-tertiary)] sm:text-sm">{active.desc}</p>
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <Demo />
                </div>
                <div className="flex shrink-0 items-center justify-between border-t border-[var(--m-border-primary)] pt-4">
                  <span className="text-[11px] font-semibold tabular-nums text-slate-600">
                    Feature {num(idx)} of {num(items.length - 1)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => go(-1)} className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] px-3 py-1.5 text-xs font-bold text-[var(--m-text-secondary)] transition-colors hover:border-emerald-500/50 hover:text-emerald-500">
                      Previous
                    </button>
                    <button type="button" onClick={() => go(1)} className="rounded-lg bg-[#00C975] px-3 py-1.5 text-xs font-bold text-[#ffffff] transition-colors hover:bg-[#00B368]">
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

/* ── Steps ──────────────────────────────────────────────────────────── */

export function SetupSteps({ eyebrow, title, text, steps, children }: { eyebrow: string; title: string; text: string; steps: { title: string; text: string; icon: LucideIcon }[]; children?: ReactNode }) {
  return (
    <section className={cn("border-b border-[var(--m-border-primary)] bg-[var(--m-bg-mint)] py-20 lg:py-24", GUTTER)}>
      <div className="mx-auto max-w-[1360px]">
        <SectionHeader eyebrow={eyebrow} title={title} text={text} />
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-[#00C975] text-[#ffffff]"><s.icon className="size-5" aria-hidden /></span>
                <span className="text-3xl font-extrabold text-emerald-500/20">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-4 text-base font-extrabold text-[var(--m-text-heading)]">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{s.text}</p>
            </li>
          ))}
        </ol>
        {children}
      </div>
    </section>
  );
}

/** Small numeric card used in report demos. */
export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="min-w-0 rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] px-3 py-2.5">
      <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[var(--m-text-tertiary)]">{label}</p>
      <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--m-text-heading)]">{value}</p>
      {sub && <p className={cn("text-[11px] font-semibold", tone === "good" ? "text-emerald-600" : tone === "bad" ? "text-rose-600" : "text-[var(--m-text-tertiary)]")}>{sub}</p>}
    </div>
  );
}
