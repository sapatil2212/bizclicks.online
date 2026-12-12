"use client";

import { useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CLINIC_FEATURES, clinicHref, type ClinicSlug } from "./clinic-nav";

const loading = () => <div className="min-h-[520px] animate-pulse rounded-2xl border border-slate-200 bg-slate-50 motion-reduce:animate-none" aria-hidden />;

/** Each demo is its own chunk, so a page downloads only the one it shows. */
const DEMOS: Record<ClinicSlug, ComponentType> = {
  "appointment-booking": dynamic(() => import("./demos/appointment-booking-demo"), { loading }),
  "live-queue": dynamic(() => import("./demos/live-queue-demo"), { loading }),
  reminders: dynamic(() => import("./demos/reminders-demo"), { loading }),
  "ai-receptionist": dynamic(() => import("./demos/ai-receptionist-demo"), { loading }),
  consultation: dynamic(() => import("./demos/consultation-demo"), { loading }),
  "digital-prescriptions": dynamic(() => import("./demos/digital-prescriptions-demo"), { loading }),
  "patient-records": dynamic(() => import("./demos/patient-records-demo"), { loading }),
  "staff-and-doctors": dynamic(() => import("./demos/staff-and-doctors-demo"), { loading }),
};

export function ClinicDemo({ slug }: { slug: ClinicSlug }) {
  const Demo = DEMOS[slug];
  return <Demo />;
}

/** The overview page's switcher: every demo, one at a time. */
export function ClinicDemoExplorer({ hints }: { hints: Record<ClinicSlug, string> }) {
  const [slug, setSlug] = useState<ClinicSlug>(CLINIC_FEATURES[0].slug);
  return (
    <div>
      <div role="group" aria-label="Choose a feature to try" className="-mx-8 flex gap-2 overflow-x-auto px-8 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
        {CLINIC_FEATURES.map((f) => (
          <button
            key={f.slug}
            type="button"
            aria-pressed={f.slug === slug}
            onClick={() => setSlug(f.slug)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600",
              f.slug === slug ? "border-emerald-600 bg-emerald-600 !text-white" : "border-slate-200 bg-white text-[var(--m-text-secondary)] hover:border-emerald-400"
            )}
          >
            <f.icon className="size-4" aria-hidden /> {f.name}
          </button>
        ))}
      </div>
      <div className="mb-4 mt-5 flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
        <p className="text-sm text-[var(--m-text-secondary)]">{hints[slug]}</p>
        <Link href={clinicHref(slug)} className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-emerald-700 hover:underline">
          Learn more <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <ClinicDemo key={slug} slug={slug} />
    </div>
  );
}
