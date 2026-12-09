"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CheckCheck, TrendingUp, Users, BarChart2, ChevronDown } from "lucide-react";

export function CampaignMockup() {
  const reduced = useReducedMotion();

  return (
    <motion.div
      animate={reduced ? undefined : { y: [0, -8, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      className="relative w-full max-w-[520px] mx-auto select-none"
      aria-hidden="true"
    >
      {/* Glow behind */}
      <div className="absolute inset-0 -z-10 bg-emerald-500/10 blur-3xl rounded-3xl" />

      {/* Main dashboard card */}
      <div className="rounded-2xl border border-[var(--m-border-primary)] bg-[var(--m-bg-glass)] backdrop-blur-md shadow-2xl overflow-hidden">

        {/* Dashboard header bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)]/60">
          <span className="text-sm font-bold text-[var(--m-text-heading)]">Campaign Manager</span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm">
              + New Campaign
            </span>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {/* Campaign list card */}
          <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-3.5">
            <div className="flex items-start justify-between mb-2.5">
              <div>
                <p className="text-xs font-bold text-[var(--m-text-heading)]">Summer Launch 2024</p>
                <p className="text-[10px] text-[var(--m-text-muted)] mt-0.5 flex items-center gap-1.5">
                  <Users className="size-3" />
                  <span>2,450 contacts</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                Sent
              </span>
            </div>

            {/* Delivery metrics row */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-[var(--m-border-primary)]">
              {[
                { label: "Sent", value: "2,450", color: "text-[var(--m-text-secondary)]" },
                { label: "Delivered", value: "2,381", color: "text-emerald-500" },
                { label: "Read", value: "1,892", color: "text-teal-400" },
              ].map((m) => (
                <div key={m.label} className="text-center">
                  <p className={`text-sm font-bold ${m.color}`}>{m.value}</p>
                  <p className="text-[9px] text-[var(--m-text-muted)]">{m.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Two-column: audience + WA preview */}
          <div className="grid grid-cols-5 gap-3">
            {/* Audience tags */}
            <div className="col-span-2 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-3">
              <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--m-text-muted)] mb-2">Audience</p>
              <div className="flex flex-wrap gap-1">
                {["Existing Customers", "Delhi NCR", "High Value"].map((tag) => (
                  <span key={tag} className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-500">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* WhatsApp phone preview */}
            <div className="col-span-3 rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] overflow-hidden">
              {/* WA green header */}
              <div className="flex items-center gap-2 px-3 py-2 bg-[#075E54]">
                <div className="size-5 rounded-full bg-white/20 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-white">CN</span>
                </div>
                <p className="text-[10px] font-bold text-white">ChatNexGen</p>
              </div>
              {/* Message bubble */}
              <div className="p-2 bg-[#ECE5DD] dark:bg-[#1a1a2e] min-h-[72px]">
                <div className="inline-block bg-white dark:bg-[#2a2a3e] rounded-lg rounded-tl-none px-2.5 py-1.5 max-w-[90%] shadow-sm">
                  <p className="text-[9px] text-[var(--m-text-primary)] leading-relaxed">
                    Hi Rahul! 🌟 Check out our Summer Launch — exclusive deals just for you.
                  </p>
                  <div className="flex items-center justify-end gap-0.5 mt-1">
                    <span className="text-[8px] text-[var(--m-text-muted)]">10:30 am</span>
                    <CheckCheck className="size-2.5 text-teal-500" />
                  </div>
                </div>
                {/* Quick reply buttons */}
                <div className="flex gap-1 mt-1.5">
                  {["View Offer", "Contact Us"].map((btn) => (
                    <span key={btn} className="rounded-full bg-white dark:bg-[#2a2a3e] border border-[var(--m-border-primary)] px-2 py-0.5 text-[8px] font-semibold text-[#00C975]">
                      {btn}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating analytics mini-cards */}
      <div className="absolute -right-4 top-16 flex flex-col gap-2">
        {[
          { label: "Sent", value: "2,450", trend: "+", icon: BarChart2 },
          { label: "Read", value: "1,892", trend: "↑", icon: TrendingUp },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-glass)] backdrop-blur-md px-3 py-2 shadow-lg flex items-center gap-2 min-w-[100px]">
            <card.icon className="size-3 text-emerald-500" />
            <div>
              <p className="text-xs font-bold text-[var(--m-text-heading)]">{card.value}</p>
              <p className="text-[9px] text-[var(--m-text-muted)]">{card.label}</p>
            </div>
            <span className="ml-auto text-[9px] font-bold text-emerald-500">{card.trend}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
