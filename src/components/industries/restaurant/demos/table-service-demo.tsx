"use client";

import { useState } from "react";
import { BellRing, Droplets, HandPlatter, Receipt, Sparkles, type LucideIcon } from "lucide-react";
import { DemoFrame, PanelTitle } from "@/components/features/clinic/demos/kit";
import {
  DEFAULT_NOTIFICATION_TEMPLATES, REQUEST_TYPE_LABEL, TABLE_STATUSES, TABLE_STATUS_LABEL, renderTemplate,
  type RequestStatus, type RequestType, type TableStatus,
} from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";
import { GuestPhone, RESTAURANT, StatusBadge } from "../sample";

interface Req {
  id: number;
  table: string;
  type: RequestType;
  status: RequestStatus;
  ago: string;
}

const BUTTONS: { type: Exclude<RequestType, "other">; icon: LucideIcon; label: string }[] = [
  { type: "waiter", icon: HandPlatter, label: "Call waiter" },
  { type: "water", icon: Droplets, label: "Water" },
  { type: "bill", icon: Receipt, label: "Get the bill" },
  { type: "cleaning", icon: Sparkles, label: "Clean table" },
];

const START_REQS: Req[] = [{ id: 1, table: "Table 2", type: "water", status: "acknowledged", ago: "3 min ago" }];
const START_TABLES: { name: string; seats: number; status: TableStatus }[] = [
  { name: "T1", seats: 2, status: "available" },
  { name: "T2", seats: 4, status: "occupied" },
  { name: "T3", seats: 4, status: "reserved" },
  { name: "T4", seats: 6, status: "occupied" },
  { name: "T5", seats: 2, status: "cleaning" },
  { name: "T6", seats: 4, status: "available" },
  { name: "T7", seats: 4, status: "occupied" },
  { name: "T8", seats: 8, status: "available" },
];

const TABLE_STYLE: Record<TableStatus, string> = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-800",
  occupied: "border-amber-200 bg-amber-50 text-amber-800",
  reserved: "border-sky-200 bg-sky-50 text-sky-800",
  cleaning: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function TableServiceDemo() {
  const [reqs, setReqs] = useState(START_REQS);
  const [tables, setTables] = useState(START_TABLES);
  const [sent, setSent] = useState<RequestType | null>(null);
  const [alert, setAlert] = useState<string | null>(null);

  const ask = (type: RequestType) => {
    setReqs((r) => [{ id: Date.now(), table: "Table 7", type, status: "open", ago: "Just now" }, ...r]);
    setSent(type);
    setAlert(renderTemplate(DEFAULT_NOTIFICATION_TEMPLATES.staff_request.text, { table: "Table 7", request: REQUEST_TYPE_LABEL[type] }));
  };
  const move = (id: number, status: RequestStatus) => setReqs((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
  const cycle = (name: string) =>
    setTables((list) => list.map((t) => (t.name === name ? { ...t, status: TABLE_STATUSES[(TABLE_STATUSES.indexOf(t.status) + 1) % TABLE_STATUSES.length] } : t)));
  const reset = () => { setReqs(START_REQS); setTables(START_TABLES); setSent(null); setAlert(null); };
  const open = reqs.filter((r) => r.status !== "resolved");

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]">
      <div className="border-b border-slate-200 bg-slate-50 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle>Guest&apos;s phone at Table 7</PanelTitle>
        <GuestPhone title={RESTAURANT} subtitle="Table 7 · Need something?">
          <div className="grid flex-1 grid-cols-2 content-start gap-2.5 p-4">
            {BUTTONS.map((b) => (
              <button
                key={b.type}
                type="button"
                onClick={() => ask(b.type)}
                className={cn("flex flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-[12px] font-semibold transition-colors", sent === b.type ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-[#0f172a] hover:border-emerald-400")}
              >
                <b.icon className="size-6 text-emerald-600" aria-hidden />
                {b.label}
              </button>
            ))}
            <p className="col-span-2 mt-1 min-h-10 rounded-xl bg-[#ecfdf5] p-3 text-center text-[11px] leading-snug text-[#065f46]" aria-live="polite">
              {sent ? `Done! Staff have been told: ${REQUEST_TYPE_LABEL[sent]}.` : "Tap a button. Your request reaches the staff straight away."}
            </p>
          </div>
        </GuestPhone>
      </div>

      <div className="space-y-5 p-4 sm:p-6">
        <div>
          <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">{open.length} open</span>}>Staff Requests</PanelTitle>
          {alert && (
            <p className="mb-2 flex items-center gap-2 rounded-lg bg-[#dcfce7] px-3 py-2 text-[11px] text-[#14532d] duration-300 animate-in fade-in motion-reduce:animate-none">
              <BellRing className="size-3.5 shrink-0" aria-hidden /> WhatsApp alert to staff: &ldquo;{alert}&rdquo;
            </p>
          )}
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
            {reqs.map((r) => (
              <li key={r.id} className={cn("flex items-center gap-3 px-3.5 py-2.5", r.status === "open" && "bg-amber-50/60", r.status === "resolved" && "opacity-60")}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold text-[var(--m-text-heading)]">{r.table}: {REQUEST_TYPE_LABEL[r.type]}</span>
                  <span className="text-[11px] text-[var(--m-text-tertiary)]">{r.ago}</span>
                </span>
                <StatusBadge tone={r.status === "open" ? "new" : r.status === "acknowledged" ? "work" : "done"}>{r.status === "open" ? "Open" : r.status === "acknowledged" ? "On the way" : "Resolved"}</StatusBadge>
                {r.status === "open" && <SmallButton onClick={() => move(r.id, "acknowledged")}>On my way</SmallButton>}
                {r.status === "acknowledged" && <SmallButton onClick={() => move(r.id, "resolved")}>Resolve</SmallButton>}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">Tap a table to change it</span>}>Tables</PanelTitle>
          <ul className="grid grid-cols-4 gap-2">
            {tables.map((t) => (
              <li key={t.name}>
                <button type="button" onClick={() => cycle(t.name)} className={cn("w-full rounded-xl border px-2 py-2.5 text-center transition-colors", TABLE_STYLE[t.status])} aria-label={`${t.name}, ${TABLE_STATUS_LABEL[t.status]}. Change status`}>
                  <span className="block text-[13px] font-bold">{t.name}</span>
                  <span className="block text-[10px]">{t.seats} seats</span>
                  <span className="mt-0.5 block text-[10px] font-semibold">{TABLE_STATUS_LABEL[t.status]}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DemoFrame>
  );
}

function SmallButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[var(--m-text-secondary)] transition-colors hover:border-emerald-500 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-600">
      {children}
    </button>
  );
}
