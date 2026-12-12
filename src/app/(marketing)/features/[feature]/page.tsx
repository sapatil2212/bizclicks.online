import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClinicDemo } from "@/components/features/clinic/clinic-demo";
import { CLINIC_CONTENT } from "@/components/features/clinic/clinic-content";
import { CLINIC_FEATURES, clinicHref } from "@/components/features/clinic/clinic-nav";
import { ClinicBenefits, ClinicCta, ClinicFaq, FeatureLinks, ClinicHero, ClinicSteps } from "@/components/features/clinic/clinic-sections";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ feature: string }> };

export function generateStaticParams() {
  return CLINIC_FEATURES.map((f) => ({ feature: f.slug }));
}

async function load(params: Props["params"]) {
  const { feature } = await params;
  const found = CLINIC_FEATURES.find((f) => f.slug === feature);
  if (!found) notFound();
  return { slug: found.slug, content: CLINIC_CONTENT[found.slug] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, content } = await load(params);
  return pageMeta({ title: content.metaTitle, description: content.metaDescription, path: clinicHref(slug) });
}

export default async function ClinicFeaturePage({ params }: Props) {
  const { slug, content } = await load(params);
  return (
    <div className="overflow-x-clip">
      <ClinicHero title={content.title} accent={content.accent} subtitle={content.subtitle}>
        <p className="mb-4 text-center text-[13px] font-medium text-[var(--m-text-secondary)]">{content.tryIt}</p>
        <ClinicDemo slug={slug} />
      </ClinicHero>
      <ClinicSteps steps={content.steps} />
      <ClinicBenefits benefits={content.benefits} />
      <ClinicFaq faqs={content.faqs} />
      <FeatureLinks title="More features" exclude={clinicHref(slug)} />
      <ClinicCta />
    </div>
  );
}
