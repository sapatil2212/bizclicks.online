"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Stat } from "@/components/features/feature-page/kit";
import { Panel } from "@/components/features/shared-inbox/ui/InboxMockups";
import { cn } from "@/lib/utils";

/** Analytics demos for /analytics. Sample numbers only. */

const RANGES = [7, 14, 30, 90] as const;
type Range = (typeof RANGES)[number];

const OVERVIEW: Record<Range, { contacts: number; contactsTrend: number; open: number; unread: number; bookings: number; bookingsTrend: number; upcoming: number; ai: number; inbound: number; outbound: number }> = {
  7: { contacts: 84, contactsTrend: 12, open: 23, unread: 7, bookings: 41, bookingsTrend: 8, upcoming: 16, ai: 312, inbound: 1240, outbound: 1585 },
  14: { contacts: 171, contactsTrend: 9, open: 23, unread: 7, bookings: 86, bookingsTrend: 5, upcoming: 16, ai: 640, inbound: 2510, outbound: 3170 },
  30: { contacts: 362, contactsTrend: 18, open: 23, unread: 7, bookings: 184, bookingsTrend: 14, upcoming: 16, ai: 1388, inbound: 5320, outbound: 6890 },
  90: { contacts: 1045, contactsTrend: 26, open: 23, unread: 7, bookings: 540, bookingsTrend: 21, upcoming: 16, ai: 4012, inbound: 15900, outbound: 20150 },
};

/** Fixed sample series so the server and browser draw the same chart. */
const SERIES = [
  [42, 55], [38, 49], [61, 80], [57, 71], [70, 92], [48, 60], [35, 44],
  [52, 68], [66, 85], [73, 97], [59, 76], [80, 104], [64, 83], [45, 58],
];

function RangeSwitch({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div className="flex overflow-hidden rounded-md border border-[var(--m-border-primary)] text-[11px] font-bold" role="group" aria-label="Date range">
      {RANGES.map((r) => (
        <button key={r} type="button" aria-pressed={value === r} onClick={() => onChange(r)} className={cn("px-2.5 py-1", value === r ? "bg-emerald-600 text-[#ffffff]" : "text-[var(--m-text-tertiary)] hover:bg-[var(--m-bg-secondary)]")}>
          {r}d
        </button>
      ))}
    </div>
  );
}

const trendText = (n: number) => `▲ ${n}% vs previous period`;

export function OverviewKpis({ range }: { range: Range }) {
  const o = OVERVIEW[range];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat label="New contacts" value={o.contacts.toLocaleString("en-IN")} sub={trendText(o.contactsTrend)} tone="good" />
      <Stat label="Open chats" value={o.open} sub={`${o.unread} unread`} />
      <Stat label="Bookings" value={o.bookings} sub={`${o.upcoming} upcoming`} tone="good" />
      <Stat label="AI replies" value={o.ai.toLocaleString("en-IN")} sub="sent for you" />
    </div>
  );
}

export function ActivityChart({ show = { inbound: true, outbound: true } }: { show?: { inbound: boolean; outbound: boolean } }) {
  const max = Math.max(...SERIES.flat());
  return (
    <div className="flex h-36 items-end gap-1" role="img" aria-label="Messages received and sent per day for the last 14 days">
      {SERIES.map(([inb, out], i) => (
        <div key={i} className="flex h-full flex-1 items-end justify-center gap-px">
          {show.inbound && <span className="w-full max-w-2.5 rounded-t bg-sky-400 transition-all duration-500" style={{ height: `${(inb / max) * 100}%` }} title={`Day ${i + 1}: ${inb} received`} />}
          {show.outbound && <span className="w-full max-w-2.5 rounded-t bg-emerald-500 transition-all duration-500" style={{ height: `${(out / max) * 100}%` }} title={`Day ${i + 1}: ${out} sent`} />}
        </div>
      ))}
    </div>
  );
}

/** Hero picture: the dashboard with a working range switch. */
export function HeroDashboard() {
  const [range, setRange] = useState<Range>(30);
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-extrabold text-[var(--m-text-heading)]">Business overview</p>
        <RangeSwitch value={range} onChange={setRange} />
      </div>
      <OverviewKpis range={range} />
      <div className="rounded-lg border border-[var(--m-border-primary)] p-3">
        <p className="mb-2 flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-[var(--m-text-tertiary)]">
          Messages per day
          <span className="flex items-center gap-1 normal-case tracking-normal"><span className="size-2 rounded-sm bg-sky-400" aria-hidden /> Received</span>
          <span className="flex items-center gap-1 normal-case tracking-normal"><span className="size-2 rounded-sm bg-emerald-500" aria-hidden /> Sent</span>
        </p>
        <ActivityChart />
      </div>
    </div>
  );
}

/* 01 Overview */
export function OverviewDemo() {
  const [range, setRange] = useState<Range>(7);
  const o = OVERVIEW[range];
  return (
    <Panel caption={`Last ${range} days, compared with the ${range} days before. Totals count every record, not a sample.`}>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--m-border-primary)] px-4 py-2.5">
        <span className="text-[12px] font-bold text-[var(--m-text-heading)]">Dashboard</span>
        <RangeSwitch value={range} onChange={setRange} />
      </div>
      <div className="space-y-2 p-3">
        <OverviewKpis range={range} />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Messages received" value={o.inbound.toLocaleString("en-IN")} />
          <Stat label="Messages sent" value={o.outbound.toLocaleString("en-IN")} />
        </div>
      </div>
    </Panel>
  );
}

/* 02 Activity */
export function ActivityDemo() {
  const [show, setShow] = useState({ inbound: true, outbound: true });
  const totals = SERIES.reduce((a, [i, o]) => [a[0] + i, a[1] + o], [0, 0]);
  return (
    <Panel caption={`Busiest day: day 12, with ${SERIES[11][0]} messages received. Hover a bar for that day's numbers.`}>
      <div className="flex flex-wrap gap-2 border-b border-[var(--m-border-primary)] px-4 py-2.5">
        {(["inbound", "outbound"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={show[k]} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold", show[k] ? "border-transparent bg-[var(--m-bg-secondary)] text-[var(--m-text-heading)]" : "border-dashed border-[var(--m-border-secondary)] text-[var(--m-text-tertiary)]")}>
            <span className={cn("size-2 rounded-sm", k === "inbound" ? "bg-sky-400" : "bg-emerald-500", !show[k] && "opacity-30")} aria-hidden />
            {k === "inbound" ? `Received · ${totals[0]}` : `Sent · ${totals[1]}`}
          </button>
        ))}
      </div>
      <div className="p-4">
        <ActivityChart show={show} />
        <div className="mt-1 flex justify-between text-[10px] text-[var(--m-text-tertiary)]"><span>14 days ago</span><span>Today</span></div>
      </div>
    </Panel>
  );
}

/* 03 Campaign results */
const CAMPAIGNS = [
  { name: "Diwali offer", total: 1200, delivered: 1164, read: 1018, replied: 236, failed: 36 },
  { name: "New batch launch", total: 480, delivered: 471, read: 402, replied: 58, failed: 9 },
  { name: "Service due reminder", total: 860, delivered: 812, read: 655, replied: 142, failed: 48 },
];

export function CampaignDemo() {
  const [i, setI] = useState(0);
  const c = CAMPAIGNS[i];
  const pct = (n: number) => Math.round((n / c.total) * 100);
  const rows = [
    { label: "Delivered", value: c.delivered, cls: "bg-sky-500" },
    { label: "Read", value: c.read, cls: "bg-emerald-500" },
    { label: "Replied", value: c.replied, cls: "bg-violet-500" },
    { label: "Failed", value: c.failed, cls: "bg-rose-500" },
  ];
  return (
    <Panel caption={`${pct(c.read)}% read and ${pct(c.replied)}% replied. Replies land in your team inbox.`}>
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--m-border-primary)] p-3">
        {CAMPAIGNS.map((x, j) => (
          <button key={x.name} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={cn("rounded-full px-3 py-1 text-[11px] font-bold", i === j ? "bg-emerald-600 text-[#ffffff]" : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:bg-emerald-500/10")}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="space-y-2.5 p-4">
        <p className="text-[12px] text-[var(--m-text-tertiary)]"><span className="font-bold text-[var(--m-text-heading)]">{c.total.toLocaleString("en-IN")}</span> recipients</p>
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[70px_1fr_70px] items-center gap-3 text-[12px]">
            <span className="font-semibold text-[var(--m-text-secondary)]">{r.label}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-[var(--m-bg-secondary)]"><span className={cn("block h-full rounded-full transition-all duration-500", r.cls)} style={{ width: `${pct(r.value)}%` }} /></span>
            <span className="text-right font-bold tabular-nums text-[var(--m-text-heading)]">{r.value.toLocaleString("en-IN")} · {pct(r.value)}%</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* 04 Per-person delivery */
const RECIPIENTS = [
  { name: "Ananya Rao", status: "read", at: "10:02" },
  { name: "Rohan Mehta", status: "replied", at: "10:04" },
  { name: "+91 70000 12345", status: "failed", at: "10:01", error: "This number is not on WhatsApp." },
  { name: "Imran Khan", status: "delivered", at: "10:01" },
  { name: "Neha Joshi", status: "failed", at: "10:01", error: "Meta did not deliver it to protect the customer from too many marketing messages." },
] as const;

export function RecipientsDemo() {
  const [failedOnly, setFailedOnly] = useState(false);
  const list = RECIPIENTS.filter((r) => !failedOnly || r.status === "failed");
  return (
    <Panel caption="Every recipient's status, with Meta's reason when a message fails, so you can fix the list or the timing.">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--m-border-primary)] px-4 py-2.5">
        <span className="text-[12px] font-bold text-[var(--m-text-heading)]">Diwali offer · recipients</span>
        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--m-text-secondary)]">
          <input type="checkbox" checked={failedOnly} onChange={(e) => setFailedOnly(e.target.checked)} className="accent-emerald-600" /> Failed only
        </label>
      </div>
      <ul className="min-h-[200px] divide-y divide-[var(--m-border-primary)]">
        {list.map((r) => (
          <li key={r.name} className="px-4 py-2.5 text-[12px]">
            <div className="flex items-center gap-2">
              {r.status === "failed" ? <XCircle className="size-4 text-rose-500" aria-hidden /> : <CheckCircle2 className="size-4 text-emerald-500" aria-hidden />}
              <span className="flex-1 font-semibold text-[var(--m-text-heading)]">{r.name}</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold capitalize", r.status === "failed" ? "bg-rose-500/10 text-rose-700" : "bg-emerald-500/10 text-emerald-700")}>{r.status}</span>
              <span className="w-10 text-right text-[11px] text-[var(--m-text-tertiary)]">{r.at}</span>
            </div>
            {"error" in r && <p className="mt-1 flex items-start gap-1.5 pl-6 text-[11px] text-rose-700"><AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden /> {r.error}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* 05 Bookings */
const BOOKING_STATUS = [
  { label: "Confirmed", value: 96, cls: "bg-sky-500" },
  { label: "Completed", value: 64, cls: "bg-emerald-500" },
  { label: "Pending", value: 12, cls: "bg-amber-500" },
  { label: "Cancelled", value: 12, cls: "bg-rose-500" },
];
const BOOKING_GROUP = [
  { label: "Haircut", value: 72 },
  { label: "Hair spa", value: 48 },
  { label: "Facial", value: 36 },
  { label: "Bridal makeup", value: 28 },
];

export function BookingsDemo() {
  const [view, setView] = useState<"status" | "service">("status");
  const rows = view === "status" ? BOOKING_STATUS : BOOKING_GROUP.map((g) => ({ ...g, cls: "bg-emerald-500" }));
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <Panel caption="184 bookings in the last 30 days, 14% more than the 30 days before. 16 are coming up.">
      <div className="flex gap-1.5 border-b border-[var(--m-border-primary)] p-3">
        {(["status", "service"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("rounded-full px-3 py-1 text-[11px] font-bold", view === v ? "bg-emerald-600 text-[#ffffff]" : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)]")}>
            By {v}
          </button>
        ))}
      </div>
      <div className="space-y-2.5 p-4">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[100px_1fr_36px] items-center gap-3 text-[12px]">
            <span className="truncate font-semibold text-[var(--m-text-secondary)]">{r.label}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-[var(--m-bg-secondary)]"><span className={cn("block h-full rounded-full transition-all duration-500", r.cls)} style={{ width: `${(r.value / max) * 100}%` }} /></span>
            <span className="text-right font-bold tabular-nums text-[var(--m-text-heading)]">{r.value}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* 07 Reviews */
const QR_STATS = [
  { name: "Counter standee", scans: 214, approved: 96, google: 88 },
  { name: "Bill / invoice", scans: 131, approved: 52, google: 47 },
  { name: "Thank-you message", scans: 98, approved: 61, google: 58 },
];

export function ReviewsDemo() {
  const [i, setI] = useState(0);
  const q = QR_STATS[i];
  return (
    <Panel caption={`${Math.round((q.google / q.scans) * 100)}% of people who scanned "${q.name}" went on to open your Google review page.`}>
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--m-border-primary)] p-3">
        {QR_STATS.map((x, j) => (
          <button key={x.name} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={cn("rounded-full px-3 py-1 text-[11px] font-bold", i === j ? "bg-emerald-600 text-[#ffffff]" : "bg-[var(--m-bg-secondary)] text-[var(--m-text-secondary)] hover:bg-emerald-500/10")}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 p-3">
        <Stat label="Scans" value={q.scans} />
        <Stat label="Approved drafts" value={q.approved} sub="review written" />
        <Stat label="Google opens" value={q.google} tone="good" sub="sent to Google" />
      </div>
    </Panel>
  );
}

/* 08 Automation logs */
const RUNS = [
  { name: "Welcome message", contact: "Rohan Mehta", ok: true, steps: ["Trigger: first message", "Send message", "Add tag: New lead"] },
  { name: "Hot lead alert", contact: "Ananya Rao", ok: true, steps: ["Trigger: keyword “price”", "Assign to Amit", "Send webhook"] },
  { name: "Out of office", contact: "Imran Khan", ok: false, steps: ["Trigger: new message", "Send template", "Stopped: the template is not approved yet"] },
];

export function LogsDemo() {
  const [open, setOpen] = useState(2);
  return (
    <Panel caption="Every automation and flow run is logged step by step, so you can see what happened and fix what stopped.">
      <ul className="divide-y divide-[var(--m-border-primary)]">
        {RUNS.map((r, i) => (
          <li key={r.name}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[12px] hover:bg-[var(--m-bg-secondary)]">
              {r.ok ? <CheckCircle2 className="size-4 text-emerald-500" aria-hidden /> : <XCircle className="size-4 text-rose-500" aria-hidden />}
              <span className="flex-1 font-semibold text-[var(--m-text-heading)]">{r.name}</span>
              <span className="text-[11px] text-[var(--m-text-tertiary)]">{r.contact}</span>
            </button>
            {open === i && (
              <ol className="space-y-1 px-10 pb-3 text-[11px]">
                {r.steps.map((s, j) => (
                  <li key={s} className={cn("flex items-center gap-2", !r.ok && j === r.steps.length - 1 ? "font-semibold text-rose-700" : "text-[var(--m-text-secondary)]")}>
                    <span className="grid size-4 place-items-center rounded-full bg-[var(--m-bg-secondary)] text-[9px] font-bold">{j + 1}</span> {s}
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
