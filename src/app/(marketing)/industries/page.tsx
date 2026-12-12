import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ClinicCta, ClinicHero } from "@/components/features/clinic/clinic-sections";
import { INDUSTRY_CONTENT } from "@/components/industries/industry-content";
import { INDUSTRIES, INDUSTRIES_BASE, industryHref } from "@/components/industries/industry-nav";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "WhatsApp Software for Every Industry",
  description: "See how clinics, gyms, salons, schools, shops, hotels, garages and other businesses solve everyday problems with ChatNexGen on WhatsApp.",
  path: INDUSTRIES_BASE,
});

export default function IndustriesPage() {
  return (
    <div className="overflow-x-clip">
      <ClinicHero title="Made for" accent="your kind of business" subtitle="Choose your industry to see the problems we solve, and how.">
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {INDUSTRIES.map((i) => (
            <li key={i.slug}>
              <Link href={industryHref(i.slug)} className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-[0_16px_40px_-16px_rgba(6,78,59,0.3)]">
                <span className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-600" aria-hidden>
                    <i.icon className="size-5 text-[#ffffff]" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-[var(--m-text-heading)]">{i.name}</span>
                    <span className="block text-[12px] leading-snug text-[var(--m-text-tertiary)]">{i.desc}</span>
                  </span>
                </span>
                <span className="mt-4 block flex-1 text-sm leading-relaxed text-[var(--m-text-secondary)]">{INDUSTRY_CONTENT[i.slug].subtitle}</span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700">
                  See how it helps <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </ClinicHero>
      <ClinicCta />
    </div>
  );
}
