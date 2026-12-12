"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Bot, Check, FileSpreadsheet, ImageIcon, Megaphone, Search, Sparkles, Upload, UserRound } from "lucide-react";
import { Stat } from "@/components/features/feature-page/kit";
import { Avatar, Bubble, ChatBg, Panel } from "@/components/features/shared-inbox/ui/InboxMockups";
import { cn } from "@/lib/utils";

/** CRM demos for /crm. Sample data only; nothing is saved or sent. */

const TAG_COLORS: Record<string, string> = { "Hot lead": "#ef4444", VIP: "#f59e0b", Pune: "#0ea5e9", "2 BHK": "#8b5cf6", "Follow up": "#14b8a6" };

const CONTACTS = [
  { name: "Rohan Mehta", phone: "+91 98220 41234", tags: ["Hot lead", "2 BHK", "Pune"], last: "2 min ago" },
  { name: "Ananya Rao", phone: "+91 99870 55210", tags: ["VIP", "Pune"], last: "1 h ago" },
  { name: "Imran Khan", phone: "+91 90110 87652", tags: ["Follow up"], last: "Yesterday" },
  { name: "Neha Joshi", phone: "+91 88050 33017", tags: ["2 BHK", "Follow up"], last: "2 days ago" },
  { name: "Kabir Shah", phone: "+91 97300 12458", tags: ["VIP"], last: "Last week" },
];

function TagPill({ name, on = true }: { name: string; on?: boolean }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold", on ? "text-[#ffffff]" : "text-[var(--m-text-tertiary)]")} style={on ? { background: TAG_COLORS[name] ?? "#64748b" } : undefined}>
      {name}
    </span>
  );
}

/* 01 Contacts */
export function ContactsDemo() {
  const [q, setQ] = useState("");
  const list = CONTACTS.filter((c) => !q || `${c.name} ${c.phone} ${c.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Panel caption={`${list.length} of ${CONTACTS.length} contacts. Every chat adds the person here automatically.`}>
      <div className="relative border-b border-[var(--m-border-primary)] p-3">
        <Search className="pointer-events-none absolute left-6 top-1/2 size-3.5 -translate-y-1/2 text-[var(--m-text-tertiary)]" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, number or tag (try: VIP)" aria-label="Search contacts" className="w-full rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] py-2 pl-8 pr-3 text-base text-[var(--m-text-primary)] outline-none focus:border-emerald-500 sm:text-[12px]" />
      </div>
      <ul className="min-h-[220px] divide-y divide-[var(--m-border-primary)]">
        {list.map((c) => (
          <li key={c.name} className="flex items-center gap-3 px-4 py-2.5">
            <Avatar name={c.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-bold text-[var(--m-text-heading)]">{c.name}</span>
              <span className="block text-[11px] text-[var(--m-text-tertiary)]">{c.phone} · {c.last}</span>
            </span>
            <span className="hidden flex-wrap justify-end gap-1 sm:flex">{c.tags.map((t) => <TagPill key={t} name={t} />)}</span>
          </li>
        ))}
        {list.length === 0 && <li className="px-4 py-8 text-center text-[12px] text-[var(--m-text-tertiary)]">No contact matches “{q}”.</li>}
      </ul>
    </Panel>
  );
}

/* 02 AI import */
const SOURCES = [
  { id: "sheet", label: "Excel sheet", icon: FileSpreadsheet, rows: 148, dupes: 6, note: "AI matched the Name, Mobile and City columns." },
  { id: "card", label: "Business card photo", icon: ImageIcon, rows: 1, dupes: 0, note: "AI read the name, number and company from the photo." },
  { id: "register", label: "Photo of a register", icon: Upload, rows: 23, dupes: 2, note: "AI read each handwritten line of the register." },
] as const;

export function ImportDemo() {
  const [src, setSrc] = useState<(typeof SOURCES)[number]["id"] | null>(null);
  const [busy, setBusy] = useState(false);
  const s = SOURCES.find((x) => x.id === src);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setBusy(false), 900);
    return () => clearTimeout(t);
  }, [busy]);
  return (
    <Panel caption={!s ? "Pick a file to see what AI pulls out of it." : busy ? "Reading the file…" : `${s.note} You check the list before anything is saved.`}>
      <div className="grid gap-2 p-3 sm:grid-cols-3">
        {SOURCES.map((x) => (
          <button key={x.id} type="button" aria-pressed={src === x.id} onClick={() => { setSrc(x.id); setBusy(true); }} className={cn("flex flex-col items-center gap-1.5 rounded-xl border border-dashed px-3 py-4 text-[12px] font-bold transition-colors", src === x.id ? "border-emerald-500 bg-emerald-500/8 text-emerald-700" : "border-[var(--m-border-secondary)] text-[var(--m-text-secondary)] hover:border-emerald-500/60")}>
            <x.icon className="size-5" aria-hidden /> {x.label}
          </button>
        ))}
      </div>
      {s && !busy && (
        <div className="grid grid-cols-3 gap-2 border-t border-[var(--m-border-primary)] p-3">
          <Stat label="Found" value={s.rows} />
          <Stat label="Duplicates" value={s.dupes} sub="skipped" />
          <Stat label="Ready to add" value={s.rows - s.dupes} tone="good" sub="numbers checked" />
        </div>
      )}
      {busy && <div className="mx-3 mb-3 h-1.5 overflow-hidden rounded-full bg-[var(--m-bg-secondary)]"><div className="h-full w-2/3 animate-pulse rounded-full bg-emerald-500" /></div>}
    </Panel>
  );
}

/* 03 Tags and segments (same rule as campaigns: any included tag, minus anyone with an excluded tag) */
type TagState = "off" | "in" | "out";
const NEXT: Record<TagState, TagState> = { off: "in", in: "out", out: "off" };

export function SegmentsDemo() {
  const [state, setState] = useState<Record<string, TagState>>({ "2 BHK": "in", VIP: "off", Pune: "off", "Hot lead": "off", "Follow up": "off" });
  const inc = Object.keys(state).filter((t) => state[t] === "in");
  const exc = Object.keys(state).filter((t) => state[t] === "out");
  const matches = CONTACTS.filter((c) => inc.some((t) => c.tags.includes(t)) && !exc.some((t) => c.tags.includes(t)));
  return (
    <Panel caption={inc.length ? `${matches.length} ${matches.length === 1 ? "contact" : "contacts"} with ${inc.join(" or ")}${exc.length ? `, leaving out ${exc.join(" and ")}` : ""}.` : "Click a tag once to include it, twice to leave those people out."}>
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--m-border-primary)] p-3">
        {Object.keys(TAG_COLORS).map((t) => {
          const st = state[t] ?? "off";
          return (
            <button key={t} type="button" onClick={() => setState((x) => ({ ...x, [t]: NEXT[x[t] ?? "off"] }))} aria-label={`${t}: ${st === "in" ? "included" : st === "out" ? "left out" : "not used"}`} className="rounded-full">
              <span
                className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold", st === "in" ? "border-transparent text-[#ffffff]" : st === "out" ? "border-rose-300 bg-rose-50 text-rose-700 line-through" : "border-dashed border-[var(--m-border-secondary)] text-[var(--m-text-tertiary)]")}
                style={st === "in" ? { background: TAG_COLORS[t] } : undefined}
              >
                {st === "in" && <Check className="size-3" aria-hidden />} {t}
              </span>
            </button>
          );
        })}
      </div>
      <ul className="min-h-[140px] divide-y divide-[var(--m-border-primary)]">
        {matches.map((c) => (
          <li key={c.name} className="flex items-center gap-3 px-4 py-2">
            <Avatar name={c.name} size="sm" />
            <span className="flex-1 truncate text-[12px] font-semibold text-[var(--m-text-heading)]">{c.name}</span>
            <span className="hidden gap-1 sm:flex">{c.tags.map((tg) => <TagPill key={tg} name={tg} />)}</span>
          </li>
        ))}
      </ul>
      <div className="border-t border-[var(--m-border-primary)] p-3">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff]" style={{ opacity: matches.length ? 1 : 0.4 }}>
          <Megaphone className="size-3.5" aria-hidden /> Campaign audience: {matches.length}
        </span>
      </div>
    </Panel>
  );
}

/* 04 Pipeline board */
export const STAGES = [
  { name: "New lead", color: "#64748b" },
  { name: "Qualified", color: "#6366f1" },
  { name: "Site visit", color: "#f59e0b" },
  { name: "Won", color: "#10b981" },
];
export const DEALS = [
  { id: "d1", title: "Rohan · 2 BHK Baner", value: 7800000, stage: 0 },
  { id: "d2", title: "Ananya · 3 BHK Aundh", value: 12500000, stage: 1 },
  { id: "d3", title: "Imran · Office space", value: 4200000, stage: 2 },
  { id: "d4", title: "Neha · 2 BHK Baner", value: 7400000, stage: 1 },
  { id: "d5", title: "Kabir · Plot Wakad", value: 6100000, stage: 3 },
];
export const lakh = (n: number) => `₹${(n / 100000).toLocaleString("en-IN", { maximumFractionDigits: 1 })} L`;

export function PipelineBoard({ compact = false }: { compact?: boolean }) {
  const [deals, setDeals] = useState(DEALS);
  const move = (id: string) => setDeals((d) => d.map((x) => (x.id === id ? { ...x, stage: (x.stage + 1) % STAGES.length } : x)));
  return (
    <div className={cn("grid gap-2", compact ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 md:grid-cols-4")}>
      {STAGES.map((s, i) => {
        const here = deals.filter((d) => d.stage === i);
        return (
          <div key={s.name} className="min-w-0 rounded-xl bg-[var(--m-bg-secondary)] p-2">
            <p className="flex items-center gap-1.5 px-1 text-[11px] font-bold text-[var(--m-text-heading)]">
              <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden /> <span className="truncate">{s.name}</span>
              <span className="ml-auto text-[10px] font-semibold text-[var(--m-text-tertiary)]">{here.length}</span>
            </p>
            <p className="px-1 text-[10px] font-semibold tabular-nums text-[var(--m-text-tertiary)]">{lakh(here.reduce((a, d) => a + d.value, 0))}</p>
            <ul className="mt-2 space-y-1.5">
              {here.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => move(d.id)} title="Move to the next stage" className="group w-full rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-primary)] p-2 text-left shadow-xs transition-colors hover:border-emerald-500/60">
                    <span className="block truncate text-[11px] font-bold text-[var(--m-text-heading)]">{d.title}</span>
                    <span className="mt-0.5 flex items-center justify-between text-[10px] font-semibold text-emerald-700">
                      {lakh(d.value)} <ArrowRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function PipelineDemo() {
  return (
    <Panel caption="Click a deal to move it to the next stage. Stage totals update straight away.">
      <div className="p-3"><PipelineBoard /></div>
    </Panel>
  );
}

/* 05 Ready-made and AI pipelines */
const TEMPLATES = [
  { name: "Real Estate", stages: ["Enquiry", "Requirement Captured", "Site Visit Scheduled", "Site Visit Done", "Negotiation", "Booking Done"] },
  { name: "Admissions", stages: ["Enquiry", "Counselling", "Application", "Documents Verified", "Fee Pending", "Enrolled"] },
  { name: "E-commerce Orders", stages: ["Interested", "Cart / Quote", "Payment Pending", "Paid", "Shipped", "Delivered"] },
  { name: "Patient Journey", stages: ["Enquiry", "Appointment Booked", "Consulted", "Treatment Plan Shared", "In Treatment", "Completed"] },
  { name: "Agency / Services", stages: ["Lead", "Discovery Call", "Proposal", "Contract", "Active Project", "Closed Won"] },
];
const AI_RESULT = { name: "Interior design studio", stages: ["New Enquiry", "Site Measurement", "Design Shared", "Quote Sent", "Work in Progress", "Handover"] };

export function TemplatesDemo() {
  const [pick, setPick] = useState(0);
  const [ai, setAi] = useState<"idle" | "busy" | "done">("idle");
  useEffect(() => {
    if (ai !== "busy") return;
    const t = setTimeout(() => setAi("done"), 1000);
    return () => clearTimeout(t);
  }, [ai]);
  const shown = ai === "done" ? AI_RESULT : TEMPLATES[pick];
  return (
    <Panel caption={ai === "done" ? "AI designed these stages from one line about your business. Rename or reorder them any time." : "Start from a ready-made pipeline, or let AI design one for you."}>
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--m-border-primary)] p-3">
        {TEMPLATES.map((t, i) => (
          <button key={t.name} type="button" aria-pressed={ai !== "done" && pick === i} onClick={() => { setPick(i); setAi("idle"); }} className={cn("rounded-full px-3 py-1 text-[11px] font-bold", ai !== "done" && pick === i ? "bg-emerald-600 text-[#ffffff]" : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:bg-emerald-500/10")}>
            {t.name}
          </button>
        ))}
      </div>
      <ol className="flex flex-wrap items-center gap-1.5 p-4">
        {shown.stages.map((st, i) => (
          <li key={st} className="flex items-center gap-1.5">
            <span className="rounded-lg border border-[var(--m-border-primary)] bg-[var(--m-bg-secondary)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--m-text-heading)]">{st}</span>
            {i < shown.stages.length - 1 && <ArrowRight className="size-3 text-[var(--m-text-tertiary)]" aria-hidden />}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--m-border-primary)] p-3">
        <span className="min-w-0 flex-1 truncate rounded-lg bg-[var(--m-bg-secondary)] px-3 py-1.5 text-[12px] text-[var(--m-text-secondary)]">“We design home interiors in Pune”</span>
        <button type="button" disabled={ai === "busy"} onClick={() => setAi("busy")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff] disabled:opacity-60">
          <Sparkles className="size-3.5" aria-hidden /> {ai === "busy" ? "Designing…" : "Design with AI"}
        </button>
      </div>
    </Panel>
  );
}

/* 06 Ad leads */
export function AdLeadDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step === 0 || step >= 3) return;
    const t = setTimeout(() => setStep((s) => s + 1), 900);
    return () => clearTimeout(t);
  }, [step]);
  return (
    <Panel caption={step === 0 ? "Press play to see what happens when someone taps your ad." : step < 3 ? "Working…" : "A contact, a deal and an AI reply, all from one tap on your ad."}>
      <div className="grid gap-0 sm:grid-cols-2">
        <ChatBg className="min-h-[200px] sm:border-r sm:border-[var(--m-border-primary)]">
          <p className="mx-auto rounded-md bg-[#fff5d6] px-2.5 py-1 text-center text-[11px] text-[#54450f]">From your ad: “2 BHK in Baner from ₹78 L”</p>
          {step >= 1 && <Bubble from="customer" note="10:42">Hi, I want more details</Bubble>}
          {step >= 2 && <Bubble from="agent" note="AI assistant">Hi! You asked about our 2 BHK homes in Baner, from ₹78 lakh. Is it for your own use?</Bubble>}
        </ChatBg>
        <ul className="space-y-2 p-4 text-[12px]">
          {[
            { at: 1, icon: UserRound, text: "New contact saved: +91 98220 41234" },
            { at: 2, icon: Bot, text: "AI replies about the exact ad they tapped" },
            { at: 3, icon: Check, text: "Deal “Ad lead: 2 BHK in Baner” added to your pipeline" },
          ].map((r) => (
            <li key={r.text} className={cn("flex items-start gap-2 rounded-lg border px-3 py-2 transition-opacity", step >= r.at ? "border-emerald-500/40 bg-emerald-500/5 opacity-100" : "border-[var(--m-border-primary)] opacity-40")}>
              <r.icon className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden />
              <span className="text-[var(--m-text-secondary)]">{r.text}</span>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => setStep(1)} className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-[#ffffff]">
              {step === 0 ? "Play" : "Play again"}
            </button>
          </li>
        </ul>
      </div>
    </Panel>
  );
}

/* 07 Follow-ups */
const NUDGES = [
  { after: "3 hours", text: "Hi Rohan, just checking in. Any question I can answer about the Baner homes?" },
  { after: "10 hours", text: "Hi Rohan, if you like I can book a site visit at a time that suits you. Just reply here." },
  { after: "21 hours", text: "Hi Rohan, this is my last note so I don't disturb you. Reply whenever you're ready! 🙏" },
];

export function FollowUpDemo() {
  const [replyAt, setReplyAt] = useState<number | null>(null);
  const sent = replyAt === null ? NUDGES.length : replyAt;
  return (
    <Panel caption={replyAt === null ? "Up to three friendly follow-ups in the 24 hours after a lead goes quiet, sent only in the daytime." : "The customer replied, so the follow-ups stopped by themselves."}>
      <ChatBg className="min-h-[230px]">
        <Bubble from="customer" note="Monday 11:05">What&apos;s the price of the 2 BHK?</Bubble>
        <Bubble from="agent" note="11:06">It starts at ₹78 lakh. Would you like to see it?</Bubble>
        {NUDGES.slice(0, sent).map((n) => (
          <div key={n.after} className="space-y-1">
            <p className="mx-auto w-fit rounded-md bg-[#fff5d6] px-2 py-0.5 text-[10px] text-[#54450f]">No reply for {n.after}</p>
            <Bubble from="agent" note="Automatic follow-up">{n.text}</Bubble>
          </div>
        ))}
        {replyAt !== null && <Bubble from="customer" note="Just now">Yes, Sunday morning works!</Bubble>}
      </ChatBg>
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--m-border-primary)] p-3 text-[11px] font-semibold text-[var(--m-text-tertiary)]">
        The customer replies after
        {[0, 1, 2].map((i) => (
          <button key={i} type="button" aria-pressed={replyAt === i + 1} onClick={() => setReplyAt(i + 1)} className={cn("rounded-full px-2.5 py-1 font-bold", replyAt === i + 1 ? "bg-emerald-600 text-[#ffffff]" : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]")}>
            follow-up {i + 1}
          </button>
        ))}
        <button type="button" onClick={() => setReplyAt(null)} className="underline-offset-2 hover:underline">never</button>
      </div>
    </Panel>
  );
}

/* 08 Reports */
/** Same rule as the real report: first stage 10%, rising to 90% before the last stage; won 100%, lost left out. */
const CHANCE = [0.1, 0.5, 0.9, 1];

export function ReportsDemo() {
  const [status, setStatus] = useState<Record<string, "open" | "won" | "lost">>({});
  const stats = useMemo(() => {
    const live = DEALS.filter((d) => status[d.id] !== "lost");
    const wonNow = (d: (typeof DEALS)[number]) => status[d.id] === "won" || (d.stage === 3 && status[d.id] !== "lost");
    const open = live.filter((d) => !wonNow(d));
    const total = live.reduce((a, d) => a + d.value, 0);
    return {
      count: live.length,
      total,
      weighted: open.reduce((a, d) => a + d.value * CHANCE[d.stage], 0),
      won: DEALS.filter(wonNow).length,
      lost: DEALS.filter((d) => status[d.id] === "lost").length,
    };
  }, [status]);
  return (
    <Panel caption="Weighted value counts each open deal by how far along it is. Mark a deal won or lost to see the report change.">
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
        <Stat label="Pipeline value" value={lakh(stats.total)} sub={`${stats.count} deals`} />
        <Stat label="Weighted value" value={lakh(stats.weighted)} tone="good" sub="likely to close" />
        <Stat label="Won this month" value={stats.won} tone="good" />
        <Stat label="Lost this month" value={stats.lost} tone={stats.lost ? "bad" : undefined} />
      </div>
      <ul className="divide-y divide-[var(--m-border-primary)] border-t border-[var(--m-border-primary)]">
        {DEALS.filter((d) => d.stage < 3).map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[12px]">
            <span className="min-w-0 flex-1 truncate font-semibold text-[var(--m-text-heading)]">{d.title}</span>
            <span className="text-[11px] text-[var(--m-text-tertiary)]">{STAGES[d.stage].name} · {Math.round(CHANCE[d.stage] * 100)}%</span>
            {(["won", "lost"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={status[d.id] === v} onClick={() => setStatus((s) => ({ ...s, [d.id]: s[d.id] === v ? "open" : v }))} className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", status[d.id] === v ? (v === "won" ? "bg-emerald-600 text-[#ffffff]" : "bg-rose-600 text-[#ffffff]") : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]")}>
                {v === "won" ? "Won" : "Lost"}
              </button>
            ))}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
