"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BookDemoTrigger } from "@/components/marketing/book-demo-trigger";

export function FinalCTA() {
  const reduced = useReducedMotion();

  return (
    <section className="relative overflow-x-hidden bg-[#0f172a] px-6 sm:px-10 lg:px-16 xl:px-24 py-24 lg:py-32">
      {/* Radial glow */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-[600px] h-[300px] rounded-full bg-emerald-500/10 blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
        <motion.h2
          initial={{ opacity: 0, y: reduced ? 0 : 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-white"
        >
          Ready to Transform Your WhatsApp Business Communication?
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: reduced ? 0 : 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-sm text-slate-300 leading-relaxed"
        >
          Start managing your WhatsApp campaigns with ChatNexGen today.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: reduced ? 0 : 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.18 }}
          className="flex flex-wrap items-center justify-center gap-4 pt-2"
        >
          <Link
            href="/signup"
            className="group inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-7 py-3.5 text-sm font-bold text-white shadow-[0_6px_28px_rgba(0,201,117,0.4)] transition-all duration-300 hover:-translate-y-px hover:bg-emerald-600"
          >
            Get Started Today
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          <BookDemoTrigger className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition-all duration-300 hover:border-emerald-500/50 hover:bg-white/10">
            Book a Demo
          </BookDemoTrigger>
        </motion.div>
      </div>
    </section>
  );
}
