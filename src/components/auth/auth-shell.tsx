"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { HeroGlow } from "@/components/marketing/hero-glow";
import { useMarketingTheme } from "@/components/marketing/marketing-theme-provider";

interface AuthShellProps {
  variant: "login" | "signup";
  children: ReactNode;
  topRight?: ReactNode;
  maxWidth?: "narrow" | "wide";
  className?: string;
}

const TRUST_POINTS = ["Official WhatsApp Business API", "0% markup on Meta fees", "Live in under 30 minutes"];

/**
 * Simple two-column auth layout: a static brand panel on the left (hidden below
 * `lg`) and the form on the right, over the same green glow as the home-page hero.
 */
export function AuthShell({ children, topRight, maxWidth = "narrow", className }: AuthShellProps) {
  const { resolvedTheme } = useMarketingTheme();
  const logo =
    resolvedTheme === "light" ? "/images/logo/chatnexgen-logo-light.png" : "/images/logo/chatnexgen-logo.png";

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* Left: brand panel */}
      <aside className="hidden lg:flex w-[44%] shrink-0 flex-col justify-between bg-[var(--m-bg-secondary)] px-10 py-8">
        <Link href="/" aria-label="ChatNexGen home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="ChatNexGen" className="h-9 w-auto object-contain" />
        </Link>

        <div className="flex flex-1 items-center justify-center py-6">
          <Image
            src="/images/hero-images/hero-02.webp"
            alt="Smiling customer reading a WhatsApp restock offer from a beauty brand and replying that she placed her order"
            width={1044}
            height={902}
            priority
            sizes="30vw"
            className="h-auto w-[72%] select-none drop-shadow-[0_16px_32px_rgba(0,0,0,0.10)]"
          />
        </div>

        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[var(--m-text-tertiary)]">
          {TRUST_POINTS.map((point) => (
            <li key={point} className="flex items-center gap-1.5">
              <span className="text-emerald-500">✓</span> {point}
            </li>
          ))}
        </ul>
      </aside>

      {/* Right: form, on a centred panel set in from the bottom */}
      <section className="flex min-h-screen w-full min-w-0 flex-col pb-6 lg:px-10 lg:pb-12">
        <div className="relative mx-auto flex w-full max-w-[560px] flex-1 flex-col">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-b-[2rem] bg-white">
            <HeroGlow />
          </div>
          <div className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:px-10">
            <Link href="/" className="lg:hidden" aria-label="ChatNexGen home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="ChatNexGen" className="h-8 w-auto object-contain" />
            </Link>
            <div className="ml-auto text-xs">{topRight}</div>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-10">
            <div className={cn("w-full [&_input]:bg-white", maxWidth === "wide" ? "max-w-[560px]" : "max-w-[400px]", className)}>
              {children}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
