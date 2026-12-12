import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroGlow } from "@/components/marketing/hero-glow";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { GUTTER } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";

const PRIMARY =
  "group inline-flex items-center justify-center gap-2 rounded-lg bg-[#00C975] px-5 py-2.5 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:-translate-y-px hover:bg-[#00B368]";
const SECONDARY =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--m-border-secondary)] bg-white px-5 py-2.5 text-xs font-semibold text-[var(--m-text-heading)] transition-colors hover:border-emerald-500 hover:text-emerald-600";

export function QrCodesCta() {
  return (
    <section className={cn("relative overflow-hidden bg-white py-16 text-center lg:py-20", GUTTER)}>
      <HeroGlow />
      <div className="relative z-10 mx-auto max-w-xl">
        <h2 className="text-balance text-2xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-3xl">
          Your first QR code is ready in 60 seconds
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--m-text-tertiary)]">
          Set it up yourself, or let us walk you through it with your own logo and booking link.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link href="/signup" className={PRIMARY}>
            Get started free
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
          </Link>
          <BookDemoTrigger className={SECONDARY}>Book a demo</BookDemoTrigger>
        </div>
      </div>
    </section>
  );
}
