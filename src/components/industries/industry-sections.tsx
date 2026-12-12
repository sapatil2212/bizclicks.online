import Link from "next/link";
import { GUTTER, Heading } from "@/components/features/clinic/clinic-sections";
import { cn } from "@/lib/utils";
import { INDUSTRY_FEATURES } from "./industry-features";
import type { IndustryContent } from "./industry-content";
import { INDUSTRIES, industryHref, type IndustrySlug } from "./industry-nav";

/** What this industry uses, each with one line on what it does for them. */
export function IndustryFeatures({ title, features }: { title: string; features: IndustryContent["features"] }) {
  return (
    <section className={cn("bg-emerald-50/60 py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto max-w-[1120px]">
        <Heading>{title}</Heading>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ key, text }) => {
            const f = INDUSTRY_FEATURES[key];
            return (
              <li key={key} className="flex gap-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-600" aria-hidden>
                  <f.icon className="size-[18px] text-[#ffffff]" />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--m-text-heading)]">
                    {f.href ? <Link href={f.href} className="hover:text-emerald-700 hover:underline">{f.name}</Link> : f.name}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--m-text-tertiary)]">{text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function IndustryLinks({ title, exclude }: { title: string; exclude?: IndustrySlug }) {
  return (
    <section className={cn("border-t border-slate-200 bg-white py-16 lg:py-20", GUTTER)}>
      <div className="mx-auto max-w-[1120px]">
        <Heading>{title}</Heading>
        <ul className="mt-8 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {INDUSTRIES.filter((i) => i.slug !== exclude).map((i) => (
            <li key={i.slug}>
              <Link href={industryHref(i.slug)} className="group -mx-3 flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-emerald-50">
                <i.icon className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
                <span>
                  <span className="block text-[14px] font-semibold text-[var(--m-text-heading)] group-hover:text-emerald-700">{i.name}</span>
                  <span className="block text-[13px] leading-snug text-[var(--m-text-tertiary)]">{i.desc}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
