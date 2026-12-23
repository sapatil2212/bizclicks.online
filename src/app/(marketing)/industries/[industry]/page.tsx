import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CLINIC_CONTENT } from "@/components/features/clinic/clinic-content";
import { ClinicDemoExplorer } from "@/components/features/clinic/clinic-demo";
import { CLINIC_FEATURES, type ClinicSlug } from "@/components/features/clinic/clinic-nav";
import { ClinicCta, ClinicFaq, ClinicHero, ClinicSteps, GUTTER, Heading } from "@/components/features/clinic/clinic-sections";
import { COMMON_FAQS, GET_STARTED, INDUSTRY_CONTENT } from "@/components/industries/industry-content";
import { INDUSTRY_FEATURES } from "@/components/industries/industry-features";
import { INDUSTRIES, industryHref } from "@/components/industries/industry-nav";
import { IndustryFeatures, IndustryLinks } from "@/components/industries/industry-sections";
import { ProblemSolver } from "@/components/industries/problem-solver";
import { RestaurantExplorer } from "@/components/industries/restaurant/restaurant-explorer";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ industry: string }> };

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ industry: i.slug }));
}

async function load(params: Props["params"]) {
  const { industry } = await params;
  const found = INDUSTRIES.find((i) => i.slug === industry);
  if (!found) notFound();
  return { slug: found.slug, name: found.name, content: INDUSTRY_CONTENT[found.slug] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, content } = await load(params);
  return pageMeta({ title: content.metaTitle, description: content.metaDescription, path: industryHref(slug) });
}

const CLINIC_HINTS = Object.fromEntries(CLINIC_FEATURES.map((f) => [f.slug, CLINIC_CONTENT[f.slug].tryIt])) as Record<ClinicSlug, string>;

export default async function IndustryPage({ params }: Props) {
  const { slug, name, content } = await load(params);
  const problems = content.problems.map((p) => {
    const f = INDUSTRY_FEATURES[p.feature];
    return { ...p, feature: { name: f.name, href: f.href } };
  });
  return (
    <div className="overflow-x-clip">
      <ClinicHero title={content.title} accent={content.accent} subtitle={content.subtitle}>
        <ProblemSolver problems={problems} business={content.business} />
      </ClinicHero>
      <IndustryFeatures title={`Features for ${name.toLowerCase()}`} features={content.features} />
      {slug === "healthcare" && (
        <section className={cn("bg-white py-16 lg:py-20", GUTTER)}>
          <div className="mx-auto max-w-[1120px]">
            <Heading>Try it like your staff would</Heading>
            <div className="mt-8">
              <ClinicDemoExplorer hints={CLINIC_HINTS} />
            </div>
          </div>
        </section>
      )}
      {slug === "hotels-and-restaurants" && (
        <section id="restaurant-demo" className={cn("scroll-mt-20 bg-white py-16 lg:py-20", GUTTER)}>
          <div className="mx-auto max-w-[1120px]">
            <Heading>Explore the restaurant tools</Heading>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--m-text-tertiary)]">
              Everything from the table QR code to the end-of-day report. Click through each screen the way your guests and staff would use it.
            </p>
            <div className="mt-8">
              <RestaurantExplorer />
            </div>
          </div>
        </section>
      )}
      <ClinicSteps title="How to get started" steps={GET_STARTED} />
      <ClinicFaq faqs={[...content.faqs, ...COMMON_FAQS]} />
      <IndustryLinks title="Other industries" exclude={slug} />
      <ClinicCta text={`Set it up yourself, or let us show you how it works for your ${content.customers}.`} />
    </div>
  );
}
