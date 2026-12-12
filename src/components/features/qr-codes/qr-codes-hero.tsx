import Link from "next/link";
import { ArrowRight, QrCode } from "lucide-react";
import { HeroGlow } from "@/components/marketing/hero-glow";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { GUTTER } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";

const PRIMARY =
  "group inline-flex items-center justify-center gap-2 rounded-lg bg-[#00C975] px-5 py-2.5 text-xs font-semibold !text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 ease-out hover:-translate-y-px hover:bg-[#00B368]";
const SECONDARY =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--m-border-secondary)] bg-white px-5 py-2.5 text-xs font-semibold text-[var(--m-text-heading)] transition-colors hover:border-emerald-500 hover:text-emerald-600";

const STATS = [
  { value: "3×", label: "more Google reviews" },
  { value: "0s", label: "setup time per code" },
  { value: "SVG", label: "print-ready download" },
];

export function QrCodesHero() {
  return (
    <section className={cn("relative -mt-16 overflow-hidden rounded-b-[2rem] bg-white pb-14 pt-28 sm:pb-18 sm:pt-32", GUTTER)}>
      <HeroGlow />
      <div className="relative z-10 mx-auto max-w-[1120px]">
        <div className="mx-auto max-w-2xl text-center">
          {/* eyebrow */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
            <QrCode className="size-3.5" />
            QR codes &amp; standees
          </div>

          <h1 className="text-balance text-3xl font-bold tracking-tight text-[var(--m-text-heading)] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            One scan to{" "}
            <span className="text-emerald-600">book, review or follow</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-[var(--m-text-tertiary)] sm:text-[15px]">
            Print a standee for your counter. Customers scan it to book a slot, leave a Google
            review, or find all your social pages — no app, no account, no calls.
          </p>

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link href="/signup" className={PRIMARY}>
              Create your QR codes free
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </Link>
            <BookDemoTrigger className={SECONDARY}>Book a demo</BookDemoTrigger>
          </div>
        </div>

        {/* quick stats */}
        <dl className="mx-auto mt-12 grid max-w-lg grid-cols-3 gap-6 text-center sm:max-w-xl">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-2xl border border-[var(--m-border-primary)] bg-white/60 px-4 py-4 backdrop-blur-sm">
              <dt className="text-2xl font-extrabold text-emerald-600 sm:text-3xl">{s.value}</dt>
              <dd className="mt-1 text-[11px] font-medium leading-tight text-[var(--m-text-tertiary)]">{s.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
