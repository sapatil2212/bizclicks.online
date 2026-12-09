"use client";

import dynamic from "next/dynamic";

const BroadcastingFeatures = dynamic(
  () =>
    import("@/components/features/whatsapp-broadcasting/BroadcastingFeatures").then(
      (m) => m.BroadcastingFeatures
    ),
  { ssr: false }
);

const HowItWorks = dynamic(
  () =>
    import("@/components/features/whatsapp-broadcasting/HowItWorks").then(
      (m) => m.HowItWorks
    ),
  { ssr: false }
);

const FinalCTA = dynamic(
  () =>
    import("@/components/features/whatsapp-broadcasting/FinalCTA").then(
      (m) => m.FinalCTA
    ),
  { ssr: false }
);

const BroadcastingFAQ = dynamic(
  () =>
    import("@/components/features/whatsapp-broadcasting/BroadcastingFAQ").then(
      (m) => m.BroadcastingFAQ
    ),
  { ssr: false }
);

/** Sections 4–5: BroadcastingFeatures and HowItWorks (placed between WhyWhatsApp and ProductBenefits). */
export function BelowFoldTop() {
  return (
    <>
      <BroadcastingFeatures />
      <HowItWorks />
    </>
  );
}

/** Sections 9–10: FinalCTA and BroadcastingFAQ (placed after IndustriesSection). */
export function BelowFoldBottom() {
  return (
    <>
      <FinalCTA />
      <BroadcastingFAQ />
    </>
  );
}
