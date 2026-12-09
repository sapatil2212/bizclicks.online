"use client";

import { CheckCheck } from "lucide-react";

/** Reusable container for every small inline mockup */
function MockupShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--m-border-primary)] bg-[var(--m-bg-card)] p-4 shadow-md text-left">
      {children}
    </div>
  );
}

/** 1. Bulk Campaigns */
export function BulkCampaignMockup() {
  return (
    <MockupShell>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-[var(--m-text-heading)]">Summer Flash Sale</span>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-500">Sent</span>
      </div>
      <p className="text-[10px] text-[var(--m-text-muted)] mb-2">3,200 contacts</p>
      <div className="w-full h-1.5 rounded-full bg-[var(--m-bg-secondary)] overflow-hidden">
        <div className="h-full w-[91%] rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
      </div>
      <div className="flex justify-between mt-1.5 text-[9px] text-[var(--m-text-muted)]">
        <span>Delivered: 2,912</span>
        <span>Read: 2,180</span>
      </div>
    </MockupShell>
  );
}

/** 2. Contact Management */
export function ContactManagementMockup() {
  const rows = [
    { name: "Priya Sharma", phone: "+91 98765 43210", tag: "Premium", status: "Active" },
    { name: "Arjun Mehta", phone: "+91 87654 32109", tag: "Lead", status: "Active" },
    { name: "Neha Gupta", phone: "+91 76543 21098", tag: "Customer", status: "Opted In" },
  ];
  return (
    <MockupShell>
      <div className="grid grid-cols-4 gap-2 mb-2 pb-1.5 border-b border-[var(--m-border-primary)]">
        {["Name", "Phone", "Tags", "Status"].map((h) => (
          <span key={h} className="text-[9px] font-bold uppercase text-[var(--m-text-muted)]">{h}</span>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r.name} className="grid grid-cols-4 gap-2 py-1.5 border-b border-[var(--m-border-primary)]/50 last:border-0">
          <span className="text-[10px] font-semibold text-[var(--m-text-primary)] truncate">{r.name}</span>
          <span className="text-[10px] text-[var(--m-text-muted)] truncate">{r.phone}</span>
          <span className="text-[10px]">
            <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-[9px] text-emerald-500">{r.tag}</span>
          </span>
          <span className="text-[10px] text-[var(--m-text-secondary)]">{r.status}</span>
        </div>
      ))}
    </MockupShell>
  );
}

/** 3. Message Templates */
export function MessageTemplateMockup() {
  return (
    <MockupShell>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-[var(--m-text-heading)]">order_confirmation</span>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-[9px] font-bold text-emerald-500 uppercase">Approved</span>
      </div>
      {[
        { label: "Header", value: "Your order is confirmed! 🎉" },
        { label: "Body", value: "Hi {{name}}, order #{{order_id}} has been placed successfully." },
        { label: "Variables", value: "{{name}}, {{order_id}}" },
        { label: "Buttons", value: "Track Order · Contact Support" },
      ].map((row) => (
        <div key={row.label} className="flex items-start gap-2 py-1.5 border-b border-[var(--m-border-primary)]/40 last:border-0">
          <span className="min-w-[60px] text-[9px] font-bold uppercase text-[var(--m-text-muted)]">{row.label}</span>
          <span className="text-[10px] text-[var(--m-text-primary)] leading-relaxed">{row.value}</span>
        </div>
      ))}
    </MockupShell>
  );
}

/** 4. Audience Segmentation */
export function AudienceSegmentationMockup() {
  return (
    <MockupShell>
      <p className="text-[9px] font-bold uppercase text-[var(--m-text-muted)] mb-2">Filter Audience</p>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {[
          { label: "Tags: Premium", active: true },
          { label: "Location: Mumbai", active: true },
          { label: "Status: Opted In", active: false },
        ].map((f) => (
          <span key={f.label} className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${f.active ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-500" : "bg-[var(--m-bg-secondary)] border-[var(--m-border-primary)] text-[var(--m-text-muted)]"}`}>
            {f.label}
          </span>
        ))}
      </div>
      <div className="rounded-lg bg-[var(--m-bg-secondary)] px-3 py-2 flex items-center justify-between">
        <span className="text-[10px] text-[var(--m-text-secondary)]">Matching contacts</span>
        <span className="text-sm font-bold text-emerald-500">1,284</span>
      </div>
    </MockupShell>
  );
}

/** 5. Personalized Messages */
export function PersonalizedMessageMockup() {
  return (
    <MockupShell>
      <p className="text-[9px] font-bold uppercase text-[var(--m-text-muted)] mb-2.5">Message Preview</p>
      <div className="rounded-lg bg-[#ECE5DD] dark:bg-[#1a1a2e] p-3">
        <div className="inline-block bg-white dark:bg-[#2a2a3e] rounded-lg rounded-tl-none px-3 py-2 shadow-sm max-w-full">
          <p className="text-[11px] text-[var(--m-text-primary)] leading-relaxed">
            Hi{" "}
            <span className="rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-1 font-semibold">{"{{name}}"}</span>
            {"! Your order "}
            <span className="rounded bg-teal-500/20 text-teal-600 dark:text-teal-400 px-1 font-semibold">{"{{order_id}}"}</span>
            {" is ready for pickup. "}
          </p>
          <div className="flex items-center justify-end mt-1">
            <CheckCheck className="size-3 text-teal-500" />
          </div>
        </div>
      </div>
    </MockupShell>
  );
}

/** 6. Interactive Messages */
export function InteractiveMessageMockup() {
  return (
    <MockupShell>
      <p className="text-[9px] font-bold uppercase text-[var(--m-text-muted)] mb-2.5">Interactive Message</p>
      <div className="rounded-lg bg-[#ECE5DD] dark:bg-[#1a1a2e] p-3">
        <div className="bg-white dark:bg-[#2a2a3e] rounded-lg rounded-tl-none px-3 py-2 shadow-sm">
          <p className="text-[11px] text-[var(--m-text-primary)] leading-relaxed mb-2">
            Explore our latest collection and get exclusive offers!
          </p>
          <div className="border-t border-[var(--m-border-primary)] pt-2 flex flex-col gap-1">
            {["View Products", "Contact Us", "Explore Offer"].map((btn) => (
              <span key={btn} className="text-center text-[10px] font-semibold text-[#00C975] border border-[var(--m-border-primary)] rounded-md py-1">
                {btn}
              </span>
            ))}
          </div>
        </div>
      </div>
    </MockupShell>
  );
}

/** 7. Campaign Scheduling */
export function SchedulingMockup() {
  return (
    <MockupShell>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-[var(--m-text-heading)]">Diwali Campaign 2024</span>
        <span className="rounded-full bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-500">Scheduled</span>
      </div>
      <div className="rounded-lg bg-[var(--m-bg-secondary)] p-3 space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[var(--m-text-muted)]">Date</span>
          <span className="font-semibold text-[var(--m-text-primary)]">28 Oct 2024</span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[var(--m-text-muted)]">Time</span>
          <span className="font-semibold text-[var(--m-text-primary)]">09:00 AM IST</span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[var(--m-text-muted)]">Audience</span>
          <span className="font-semibold text-[var(--m-text-primary)]">4,200 contacts</span>
        </div>
      </div>
    </MockupShell>
  );
}

/** 8. Campaign Analytics */
export function AnalyticsMockup() {
  return (
    <MockupShell>
      <p className="text-[9px] font-bold uppercase text-[var(--m-text-muted)] mb-3">Campaign Performance</p>
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: "Sent", value: "3,200", color: "text-[var(--m-text-secondary)]", dot: "bg-[var(--m-text-muted)]" },
          { label: "Delivered", value: "3,118", color: "text-emerald-500", dot: "bg-emerald-500" },
          { label: "Read", value: "2,491", color: "text-teal-400", dot: "bg-teal-400" },
          { label: "Failed", value: "82", color: "text-red-400", dot: "bg-red-400" },
        ].map((s) => (
          <div key={s.label} className="rounded-lg bg-[var(--m-bg-secondary)] p-2 text-center">
            <div className={`size-1.5 rounded-full ${s.dot} mx-auto mb-1.5`} />
            <p className={`text-sm font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[8px] text-[var(--m-text-muted)] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>
    </MockupShell>
  );
}
