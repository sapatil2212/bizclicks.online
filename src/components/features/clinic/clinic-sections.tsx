import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { HeroGlow } from "@/components/marketing/hero-glow";
import { cn } from "@/lib/utils";
import { FEATURES } from "../feature-nav";

export const GUTTER = "px-5 sm:px-12 lg:px-20 xl:px-32";
const PRIMARY =
  "group inline-flex items-center justify-center gap-2 rounded-lg bg-[#00C975] px-5 py-2.5 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:-translate-y-px hover:bg-[#00B368]";
const SECONDARY =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--m-border-secondary)] bg-white px-5 py-2.5 text-xs font-semibold text-[var(--m-text-heading)] transition-colors hover:border-emerald-500 hover:text-emerald-600";

/** Same white and green backdrop as the home page, with the demo inside it. */
export function ClinicHero({ title, accent, subtitle, children }: { title: string; accent: string; subtitle: string; children: ReactNode }) {
  return (
    <section className={cn("relative -mt-16 overflow-hidden rounded-b-[2rem] bg-white pb-12 pt-28 sm:pb-16 sm:pt-32", GUTTER)}>
      <HeroGlow />
      <div className="relative z-10 mx-auto max-w-[1120px]">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            {title} <span className="text-emerald-600">{accent}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-[var(--m-text-tertiary)] sm:text-[15px]">{subtitle}</p>
          <Actions className="mt-6" />
        </div>
        <div className="mt-10 sm:mt-12">{children}</div>
      </div>
    </section>
  );
}

function Actions({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col justify-center gap-2.5 sm:flex-row", className)}>
      <Link href="/signup" className={PRIMARY}>
        Get started
        <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
      </Link>
      <BookDemoTrigger className={SECONDARY}>Book a demo</BookDemoTrigger>
    </div>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-balance text-2xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-3xl">{children}</h2>;
}

export function ClinicSteps({ steps, title = "How it works" }: { steps: { title: string; text: string }[]; title?: string }) {
  return (
    <section className={cn("bg-white py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto max-w-[1120px]">
        <Heading>{title}</Heading>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="border-t-2 border-emerald-600 pt-4">
              <p className="text-[15px] font-semibold text-[var(--m-text-heading)]">
                {i + 1}. {s.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function ClinicBenefits({ benefits }: { benefits: { title: string; text: string }[] }) {
  return (
    <section className={cn("bg-emerald-50/60 py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Heading>What you get</Heading>
        <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {benefits.map((b) => (
            <li key={b.title} className="flex gap-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-600" aria-hidden>
                <Check className="size-3 stroke-[3] text-[#ffffff]" />
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--m-text-heading)]">{b.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{b.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ClinicFaq({ faqs }: { faqs: { q: string; a: string }[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section className={cn("bg-white py-16 lg:py-20", GUTTER)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Heading>Common questions</Heading>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-[var(--m-text-heading)] transition-colors hover:text-emerald-700 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-5 pr-8 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Links to every feature, leaving out the page the visitor is on. */
export function FeatureLinks({ title, exclude }: { title: string; exclude?: string }) {
  return (
    <section className={cn("border-t border-slate-200 bg-white py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto max-w-[1120px]">
        <Heading>{title}</Heading>
        <ul className="mt-8 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.filter((f) => f.href !== exclude).map((f) => (
            <li key={f.href}>
              <Link href={f.href} className="group -mx-3 flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-emerald-50">
                <f.icon className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
                <span>
                  <span className="block text-[14px] font-semibold text-[var(--m-text-heading)] group-hover:text-emerald-700">{f.name}</span>
                  <span className="block text-[13px] leading-snug text-[var(--m-text-tertiary)]">{f.desc}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ClinicCta({ title = "See it with your own business", text = "Set it up yourself, or let us walk you through it with your own services and timings." }: { title?: string; text?: string }) {
  return (
    <section className={cn("relative overflow-hidden bg-white py-16 text-center lg:py-20", GUTTER)}>
      <HeroGlow />
      <div className="relative z-10 mx-auto max-w-xl">
        <Heading>{title}</Heading>
        <p className="mt-3 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{text}</p>
        <Actions className="mt-6" />
      </div>
    </section>
  );
}
