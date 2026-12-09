"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, MessageSquare, CheckCircle2 } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";
import { CampaignMockup } from "./ui/CampaignMockup";

export function BroadcastingHero() {
  const reduced = useReducedMotion();

  const fadeUp = (delay: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay },
  });

  return (
    <section className="relative overflow-x-hidden px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      {/* Background glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-emerald-500/8 blur-[120px]" />

      <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-10 items-center">
        {/* Left — copy */}
        <div className="space-y-6 max-w-xl">
          <motion.div {...fadeUp(0)}>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-500">
              <MessageSquare className="size-3" />
              Feature
            </span>
          </motion.div>

          <motion.h1 {...fadeUp(0.08)} className="text-3xl sm:text-4xl xl:text-5xl font-extrabold leading-[1.1] tracking-tight text-[var(--m-text-heading)]">
            Send WhatsApp Broadcast Messages to Thousands of Customers — All from One Platform.
          </motion.h1>

          <motion.p {...fadeUp(0.14)} className="text-base font-medium text-[var(--m-text-primary)] leading-relaxed">
            Reach more customers, promote your products, announce new launches and share important business updates through WhatsApp Business Platform.
          </motion.p>

          <motion.p {...fadeUp(0.18)} className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            Create, personalize and manage WhatsApp broadcast campaigns using ChatNexGen. Import your contacts, organize audiences, use approved message templates and track campaign performance from one powerful dashboard.
          </motion.p>

          <motion.div {...fadeUp(0.22)}>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-500" />
              <span className="text-[11px] font-semibold text-[var(--m-text-secondary)]">Powered by WhatsApp Business Platform</span>
            </div>
          </motion.div>

          <motion.div {...fadeUp(0.26)} className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-[0_6px_24px_rgba(0,201,117,0.3)] transition-all duration-300 hover:-translate-y-px hover:bg-emerald-600"
            >
              Start Free
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <BookDemoTrigger className="inline-flex items-center gap-2 rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-6 py-3 text-sm font-bold text-[var(--m-text-heading)] transition-all duration-300 hover:border-emerald-500/50 hover:text-emerald-500">
              Book a Demo
            </BookDemoTrigger>
          </motion.div>

          <motion.p {...fadeUp(0.30)} className="text-[11px] text-[var(--m-text-muted)]">
            Simplify your customer communication. Start managing your WhatsApp campaigns with ChatNexGen.
          </motion.p>
        </div>

        {/* Right — mockup */}
        <motion.div
          initial={{ opacity: 0, x: reduced ? 0 : 32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex justify-center lg:justify-end"
        >
          <CampaignMockup />
        </motion.div>
      </div>
    </section>
  );
}
