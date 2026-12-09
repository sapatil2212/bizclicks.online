"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Wifi, Upload, FileText, Users, BarChart2 } from "lucide-react";

function StepIllustration({ step }: { step: number }) {
  if (step === 1) {
    return (
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-4 max-w-[260px]">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-[#25D366]/10 flex items-center justify-center">
            <Wifi className="size-4 text-[#25D366]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--m-text-heading)]">WhatsApp Business</p>
            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500 font-semibold">
              <CheckCircle2 className="size-3" /> Connected
            </span>
          </div>
        </div>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-4 max-w-[260px]">
        <div className="flex items-center gap-2 mb-2">
          <Upload className="size-3.5 text-emerald-500" />
          <p className="text-[10px] font-bold uppercase text-[var(--m-text-muted)]">Import Contacts</p>
        </div>
        <div className="rounded-lg bg-[var(--m-bg-secondary)] p-2">
          <div className="grid grid-cols-3 gap-2 text-[9px] font-bold text-[var(--m-text-muted)] border-b border-[var(--m-border-primary)] pb-1 mb-1">
            <span>Name</span><span>Phone</span><span>Tag</span>
          </div>
          {[["Priya S.", "+91 98…", "Lead"], ["Rahul M.", "+91 87…", "VIP"]].map(([n, p, t]) => (
            <div key={n} className="grid grid-cols-3 gap-2 text-[9px] text-[var(--m-text-secondary)] py-0.5">
              <span>{n}</span><span>{p}</span><span>{t}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-4 max-w-[260px] space-y-2">
        <p className="text-[10px] font-bold uppercase text-[var(--m-text-muted)] flex items-center gap-1.5">
          <FileText className="size-3 text-emerald-500" /> Template Editor
        </p>
        {[{ label: "Header", ph: "Order Confirmed! 🎉" }, { label: "Body", ph: "Hi {{name}}, your order is on the way." }].map((f) => (
          <div key={f.label} className="space-y-0.5">
            <p className="text-[9px] text-[var(--m-text-muted)]">{f.label}</p>
            <div className="rounded-md bg-[var(--m-input-bg)] border border-[var(--m-input-border)] px-2 py-1 text-[10px] text-[var(--m-text-secondary)]">
              {f.ph}
            </div>
          </div>
        ))}
        <button className="w-full rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-500 py-1">
          Preview
        </button>
      </div>
    );
  }
  if (step === 4) {
    return (
      <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-4 max-w-[260px] space-y-2">
        <p className="text-[10px] font-bold uppercase text-[var(--m-text-muted)] flex items-center gap-1.5">
          <Users className="size-3 text-emerald-500" /> Select Audience
        </p>
        <div className="flex flex-wrap gap-1">
          {["Premium", "Delhi NCR", "Opted In"].map((tag) => (
            <span key={tag} className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-500">
              {tag}
            </span>
          ))}
        </div>
        <button className="w-full rounded-md bg-emerald-500 text-[10px] font-bold text-white py-1.5 mt-1">
          Send Campaign
        </button>
      </div>
    );
  }
  // step 5
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-4 max-w-[260px] space-y-2">
      <p className="text-[10px] font-bold uppercase text-[var(--m-text-muted)] flex items-center gap-1.5">
        <BarChart2 className="size-3 text-emerald-500" /> Results
      </p>
      <div className="grid grid-cols-3 gap-2">
        {[{ l: "Sent", v: "3,200" }, { l: "Delivered", v: "3,118" }, { l: "Read", v: "2,491" }].map((m) => (
          <div key={m.l} className="rounded-md bg-[var(--m-bg-secondary)] p-1.5 text-center">
            <p className="text-xs font-bold text-emerald-500">{m.v}</p>
            <p className="text-[8px] text-[var(--m-text-muted)]">{m.l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const STEPS = [
  {
    num: 1,
    title: "Connect WhatsApp Account",
    desc: "Link your WhatsApp Business Account via the official Meta Business Platform. Complete your business verification steps.",
  },
  {
    num: 2,
    title: "Import Contacts",
    desc: "Upload your opted-in customer contact list. Organize contacts with tags and attributes for segmented campaigns.",
  },
  {
    num: 3,
    title: "Create Campaign",
    desc: "Choose a Meta-approved message template. Personalize variables and add interactive buttons to your campaign.",
  },
  {
    num: 4,
    title: "Select Audience & Send",
    desc: "Choose your target audience segment. Review your campaign and send or schedule it for a specific time.",
  },
  {
    num: 5,
    title: "Track Results",
    desc: "Monitor delivery status, read rates and responses in your campaign dashboard. Use insights to improve future campaigns.",
  },
];

export function HowItWorks() {
  const reduced = useReducedMotion();

  return (
    <section className="px-6 sm:px-10 lg:px-16 xl:px-24 py-20 lg:py-28">
      <div className="max-w-[1360px] mx-auto">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-[var(--m-text-heading)] mb-4">
            How WhatsApp Broadcasting Works
          </h2>
          <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">
            Get started in minutes. Run your first campaign in a few simple steps.
          </p>
        </div>

        <div className="relative space-y-10 lg:space-y-0">
          {/* Vertical connector line for large screens */}
          <div className="hidden lg:block absolute left-[calc(50%-1px)] top-8 bottom-8 w-px bg-[var(--m-border-primary)]" />

          {STEPS.map((step, i) => {
            const isEven = i % 2 === 0;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: reduced ? 0 : 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className={`relative flex flex-col lg:grid lg:grid-cols-2 lg:gap-8 items-center`}
              >
                {/* Step number circle — centered on the connector */}
                <div className="lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:top-1/2 lg:-translate-y-1/2 z-10 flex size-10 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-500 text-white text-sm font-extrabold shadow-md lg:order-none order-first mb-4 lg:mb-0">
                  {step.num}
                </div>

                {/* Text side */}
                <div className={`${isEven ? "lg:text-right lg:pr-12" : "lg:col-start-2 lg:pl-12"} space-y-2`}>
                  <h3 className="text-base font-extrabold text-[var(--m-text-heading)]">{step.title}</h3>
                  <p className="text-sm text-[var(--m-text-tertiary)] leading-relaxed">{step.desc}</p>
                </div>

                {/* Illustration side */}
                <div className={`${isEven ? "lg:col-start-2 lg:pl-12" : "lg:text-right lg:pr-12 lg:flex lg:justify-end"} mt-4 lg:mt-0`}>
                  <StepIllustration step={step.num} />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
