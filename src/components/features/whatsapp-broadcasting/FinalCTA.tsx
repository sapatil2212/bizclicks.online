"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";

const CTA_TRUST = [
  "Official Meta Cloud API",
  "0% Markup on Meta Fees",
  "Live in Under 30 Minutes",
] as const;

interface FinalCTAProps {
  badge?: string;
  title?: string;
  text?: string;
}

/** Dark closing call to action. Defaults to the WhatsApp Broadcast wording. */
export function FinalCTA({
  badge = "Ready to Scale WhatsApp Revenue?",
  title = "Launch Official WhatsApp Broadcasts That Customers Actually Open & Reply To",
  text = "Start managing your opted-in contacts, approved templates, smart retargeting, and shared team inbox from one unified ChatNexGen workspace.",
}: FinalCTAProps = {}) {
  const reduced = useReducedMotion();

  return (
    <section
      className="relative overflow-x-clip px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28"
      style={{
        background:
          "linear-gradient(135deg, #062119 0%, #0a2e22 50%, #071915 100%)",
      }}
    >
      {/* Ambient emerald glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="h-[340px] w-[720px] rounded-full bg-emerald-500/18 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduced ? 0 : 0.4 }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34d399]/35 bg-[#10b981]/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6ee7b7]">
            <Sparkles className="size-3.5" />
            {badge}
          </span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: reduced ? 0 : 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduced ? 0 : 0.45 }}
          className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[#ffffff]"
        >
          {title}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: reduced ? 0 : 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.08 }}
          className="text-sm sm:text-base text-[#cbd5e1] leading-relaxed max-w-2xl mx-auto"
        >
          {text}
        </motion.p>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.12 }}
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1"
        >
          {CTA_TRUST.map((badge) => (
            <span
              key={badge}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d1fae5]"
            >
              <CheckCircle2 className="size-3.5 text-[#34d399]" />
              {badge}
            </span>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.16 }}
          className="flex flex-wrap items-center justify-center gap-4 pt-3"
        >
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2 rounded-lg bg-[#00C975] px-7 py-3.5 text-sm font-bold text-[#ffffff] shadow-[0_6px_24px_rgba(0,201,117,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#00B368]"
          >
            Get Started Today
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>

          <BookDemoTrigger className="inline-flex items-center gap-2 rounded-xl border border-[#ffffff]/25 bg-[#ffffff]/8 px-7 py-3.5 text-sm font-bold text-[#ffffff] transition-all duration-300 hover:border-[#34d399]/60 hover:bg-[#ffffff]/14">
            Book a Demo
          </BookDemoTrigger>
        </motion.div>

        <p className="pt-2 inline-flex items-center justify-center gap-1.5 text-[11px] text-[#94a3b8]">
          <ShieldCheck className="size-3.5 text-[#34d399]" />
          No credit card required to explore · Cancel anytime
        </p>
      </div>
    </section>
  );
}
