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

/** Renders all below-the-fold client-heavy sections with ssr:false deferred loading. */
export function BelowFold() {
  return (
    <>
      <BroadcastingFeatures />
      <HowItWorks />
      <FinalCTA />
      <BroadcastingFAQ />
    </>
  );
}
