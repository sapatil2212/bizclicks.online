"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";

const TRUST_POINTS = [
  "Official Meta Cloud API",
  "0% markup on Meta fees",
  "Live in under 30 minutes",
] as const;

export function BroadcastingHero() {
  return (
    <section className="broadcast-hero-bg relative -mt-16 overflow-x-clip pt-28 pb-0 sm:pt-[120px] lg:pt-32 px-8 sm:px-20 lg:px-32 border-b border-[var(--m-border-primary)]">
      <style>{`
        .broadcast-hero-bg { background: linear-gradient(135deg, #07120e 0%, #0a1b14 100%); }
        [data-mtheme="light"] .broadcast-hero-bg { background: linear-gradient(135deg, #f8fdfa 0%, #eef9f3 100%); }
      `}</style>

      {/* Grid backdrop — same mask as homepage hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--m-grid-stroke)_1px,transparent_1px),linear-gradient(to_bottom,var(--m-grid-stroke)_1px,transparent_1px)] bg-[size:16px_16px] opacity-60 [mask-image:radial-gradient(circle_at_75%_42%,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.4)_18%,transparent_40%)] [-webkit-mask-image:radial-gradient(circle_at_75%_42%,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.4)_18%,transparent_40%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1360px]">
        <div className="grid items-end gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-4">

          {/* Left — identical structure & spacing to homepage hero */}
          <div className="flex flex-col items-start pb-6 sm:pb-8">

            {/* Eyebrow badge */}
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold text-emerald-500">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              WhatsApp Broadcasting · Official Meta Cloud API
            </div>

            {/* Headline */}
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--m-text-heading)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              Everything Your Business Needs for{" "}
              <span className="relative inline-block text-emerald-500">
                Smarter Customer Communication
              </span>
            </h1>

            {/* Subtitle */}
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--m-text-tertiary)]">
              ChatNexGen brings WhatsApp communication, team collaboration, customer engagement,
              and intelligent automation together in one powerful platform. Simplify conversations,
              strengthen customer relationships, and scale your business with confidence.
            </p>

            {/* CTAs */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-[#00C975] px-5 py-2.5 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:-translate-y-px hover:bg-[#00B368]"
              >
                Get Started
                <ArrowRight className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
              </Link>

              <BookDemoTrigger className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--m-border-secondary)] bg-[var(--m-bg-secondary)] px-5 py-2.5 text-xs font-semibold text-[var(--m-text-heading)] shadow-sm transition-all duration-300 hover:border-emerald-500/50 hover:text-emerald-500">
                Book a Demo
              </BookDemoTrigger>
            </div>

            {/* Trust points — same spacing as homepage */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[10px] font-medium sm:text-[11px]">
              {TRUST_POINTS.map((point) => (
                <span key={point} className="flex items-center gap-1.5 text-[var(--m-text-secondary)]">
                  <Check className="size-4 stroke-[3] text-emerald-500" />
                  {point}
                </span>
              ))}
            </div>
          </div>

          {/* Right — image flush to bottom border */}
          <div className="relative mx-auto w-full max-w-[640px] self-end lg:max-w-none">
            <Image
              src="/images/broadcast/broadcast.webp"
              alt="ChatNexGen WhatsApp broadcast dashboard showing campaign analytics and template builder"
              width={1240}
              height={900}
              priority
              sizes="(min-width: 1024px) 45vw, 90vw"
              className="block h-auto w-full select-none align-bottom"
            />
          </div>

        </div>
      </div>
    </section>
  );
}
