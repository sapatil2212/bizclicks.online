"use client";

import { BroadcastingFeatures } from "@/components/features/whatsapp-broadcasting/BroadcastingFeatures";
import { ComplianceAndTiers } from "@/components/features/whatsapp-broadcasting/ComplianceAndTiers";
import { HowItWorks } from "@/components/features/whatsapp-broadcasting/HowItWorks";
import { FinalCTA } from "@/components/features/whatsapp-broadcasting/FinalCTA";
import { BroadcastingFAQ } from "@/components/features/whatsapp-broadcasting/BroadcastingFAQ";

/** Sections 4–6: BroadcastingFeatures, ComplianceAndTiers, and HowItWorks. */
export function BelowFoldTop() {
  return (
    <>
      <BroadcastingFeatures />
      <ComplianceAndTiers />
      <HowItWorks />
    </>
  );
}

/** Section 10: FinalCTA and BroadcastingFAQ. */
export function BelowFoldBottom() {
  return (
    <>
      <FinalCTA />
      <BroadcastingFAQ />
    </>
  );
}
