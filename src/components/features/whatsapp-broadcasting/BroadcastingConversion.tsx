"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";

const FEATURES = [
  "Organize and import your customer contacts.",
  "Create personalized WhatsApp message campaigns.",
  "Use approved WhatsApp message templates.",
  "Schedule campaigns where supported.",
  "Monitor delivery and engagement.",
  "Manage customer conversations from one dashboard.",
];

export function BroadcastingConversion() {
  const reduced = useReducedMotion();

  return (
    <section className="relative overflow-x-hidden bg-[var(--m-bg-secondary)]/40 border-y border-[var(--m-border-primary)] px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        {/* Left — copy + feature list */}
        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)]">
            Your Next WhatsApp Campaign Starts Here
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            Connect with your customers, share important updates and manage campaigns with an easy-to-use WhatsApp broadcasting platform.
          </p>
          <ul className="space-y-3">
            {FEATURES.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                <span className="text-sm text-[var(--m-text-secondary)]">{item}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Right — signup card */}
        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.12 }}
        >
          <div className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-glass)] backdrop-blur-md p-8 shadow-2xl space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-[var(--m-text-heading)]">Get Started with ChatNexGen</h3>
              <p className="text-sm text-[var(--m-text-tertiary)]">
                Simple setup. Powerful communication. Better customer engagement.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <Link
                href="/signup"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3.5 text-sm font-bold text-white shadow-[0_6px_24px_rgba(0,201,117,0.25)] transition-all duration-300 hover:-translate-y-px hover:bg-emerald-600"
              >
                Start for Free
              </Link>
              <BookDemoTrigger className="inline-flex w-full items-center justify-center rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-6 py-3.5 text-sm font-bold text-[var(--m-text-heading)] transition-all duration-300 hover:border-emerald-500/50 hover:text-emerald-500">
                Book a Demo
              </BookDemoTrigger>
            </div>

            <p className="text-center text-xs text-[var(--m-text-muted)]">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-emerald-500 hover:text-emerald-400 transition-colors">
                Log in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
