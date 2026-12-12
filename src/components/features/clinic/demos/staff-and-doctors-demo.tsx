"use client";

import { useState } from "react";
import { Calendar, ClipboardList, LayoutDashboard, MessageSquare, MonitorPlay, Settings, type LucideIcon } from "lucide-react";
import { FEATURE_INFO, FEATURE_REQUIRES, JOB_INFO, normalizeFeatures, STAFF_FEATURES, STAFF_JOBS, type StaffFeature, type StaffJob } from "@/lib/auth/staff-access";
import { cn } from "@/lib/utils";
import { Chip, CLINIC, DemoFrame, PanelTitle, PrimaryButton, WhatsAppChat, type ChatMessage } from "./kit";

type Tab = "access" | "leave";

export default function StaffAndDoctorsDemo() {
  const [tab, setTab] = useState<Tab>("access");
  const [run, setRun] = useState(0);

  return (
    <DemoFrame onReset={() => setRun((r) => r + 1)}>
      <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-3 sm:px-6">
        <Chip active={tab === "access"} onClick={() => setTab("access")}>Staff access</Chip>
        <Chip active={tab === "leave"} onClick={() => setTab("leave")}>Emergency leave</Chip>
      </div>
      {tab === "access" ? <AccessPanel key={`a${run}`} /> : <LeavePanel key={`l${run}`} />}
    </DemoFrame>
  );
}

// ── staff access ────────────────────────────────────────────────────

/** What a staff login's menu shows, and the feature that opens each page. */
const MENU: { label: string; icon: LucideIcon; needs: StaffFeature | null }[] = [
  { label: "Dashboard", icon: LayoutDashboard, needs: null },
  { label: "Inbox", icon: MessageSquare, needs: "inbox" },
  { label: "Appointments", icon: Calendar, needs: "appointments" },
  { label: "Live Queue", icon: MonitorPlay, needs: "live_queue" },
  { label: "Patients", icon: ClipboardList, needs: "patients" },
  { label: "Settings", icon: Settings, needs: null },
];

function AccessPanel() {
  const [job, setJob] = useState<StaffJob>("reception");
  const [features, setFeatures] = useState<StaffFeature[]>(JOB_INFO.reception.defaults);

  const toggle = (f: StaffFeature) =>
    setFeatures((list) =>
      list.includes(f)
        ? // Turning one off also turns off whatever depends on it.
          list.filter((x) => x !== f && !FEATURE_REQUIRES[x]?.includes(f))
        : normalizeFeatures([...list, f])
    );

  return (
    <div className="grid lg:grid-cols-[1.35fr_1fr]">
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle>New staff login</PanelTitle>
        <div className="flex flex-wrap gap-2">
          {STAFF_JOBS.map((j) => (
            <Chip
              key={j}
              active={j === job}
              onClick={() => {
                setJob(j);
                setFeatures(JOB_INFO[j].defaults);
              }}
            >
              {JOB_INFO[j].label}
            </Chip>
          ))}
        </div>
        <fieldset className="mt-5">
          <legend className="mb-2 text-[13px] font-semibold text-[var(--m-text-heading)]">What can they use?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {STAFF_FEATURES.map((f) => {
              const on = features.includes(f);
              return (
                <label key={f} className={cn("flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors", on ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-slate-300")}>
                  <input type="checkbox" checked={on} onChange={() => toggle(f)} className="mt-0.5 size-4 shrink-0 accent-emerald-600" />
                  <span>
                    <span className="block text-[12px] font-semibold text-[var(--m-text-primary)]">{FEATURE_INFO[f].label}</span>
                    <span className="block text-[11px] leading-snug text-[var(--m-text-tertiary)]">{FEATURE_INFO[f].description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle>What they see after logging in</PanelTitle>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="border-b border-slate-200 px-2 pb-2.5 text-[12px] font-semibold text-[var(--m-text-heading)]">{CLINIC}</p>
          <ul className="mt-2 space-y-0.5">
            {MENU.map((m) => {
              const on = !m.needs || features.includes(m.needs);
              return (
                <li key={m.label} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-2 text-[12px] transition-opacity", on ? "font-medium text-[var(--m-text-primary)]" : "text-[var(--m-text-muted)] line-through opacity-50")}>
                  <m.icon className="size-4 shrink-0" aria-hidden />
                  {m.label}
                  {!on && <span className="sr-only">(hidden)</span>}
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--m-text-tertiary)]">Medical notes, billing settings and other admin pages never appear for staff.</p>
      </div>
    </div>
  );
}

// ── emergency leave ─────────────────────────────────────────────────

const DR = "Dr. Meera Kulkarni";
const VISITS = [
  { id: "neha", name: "Neha Deshmukh", time: "10:30 AM", ref: "BK-2041" },
  { id: "imran", name: "Imran Khan", time: "10:45 AM", ref: "BK-2042" },
  { id: "kavita", name: "Kavita Shinde", time: "11:00 AM", ref: "BK-2043", rebooked: true },
];
type Stage = "working" | "leave" | "back";

function LeavePanel() {
  const [stage, setStage] = useState<Stage>("working");
  const [who, setWho] = useState(VISITS[0].id);
  const visit = VISITS.find((v) => v.id === who) ?? VISITS[0];

  const status = (v: (typeof VISITS)[number]): { text: string; tone: string } => {
    if (stage === "working") return { text: "Booked", tone: "bg-slate-100 text-[var(--m-text-secondary)]" };
    if (stage === "leave") return v.rebooked ? { text: "Rebooked with Dr. Sameer", tone: "bg-sky-50 text-sky-800" } : { text: "Cancelled, patient told", tone: "bg-rose-50 text-rose-700" };
    return v.rebooked ? { text: "Left as is: already rebooked", tone: "bg-sky-50 text-sky-800" } : { text: "Back at original time", tone: "bg-emerald-50 text-emerald-800" };
  };

  const first = visit.name.split(" ")[0];
  const messages: ChatMessage[] = [];
  if (stage !== "working") {
    messages.push({ id: `${who}-leave`, from: "clinic", text: `Hello ${first},\n\nWe are sorry to inform you that ${DR} is unavailable on Thursday, so your appointment at ${CLINIC} scheduled for ${visit.time} has been cancelled.\n\nBooking ID: ${visit.ref}\n\nPlease reply to this message and we will help you choose another date or another doctor.` });
    if (visit.rebooked) messages.push({ id: `${who}-ask`, from: "patient", text: "Please book me with Dr. Sameer instead" }, { id: `${who}-ok`, from: "clinic", text: "Done. You are booked with Dr. Sameer Joshi on Thursday." });
  }
  if (stage === "back" && !visit.rebooked) {
    messages.push({ id: `${who}-back`, from: "clinic", text: `Hello ${first},\n\n${DR} is available again, and your appointment at ${CLINIC} has been reinstated at the original time.\n\nDate: Thursday\nTime: ${visit.time}\n\nYou do not need to book again.` });
  }

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr]">
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
          <div>
            <p className="text-[14px] font-semibold text-[var(--m-text-heading)]">{DR}</p>
            <p className="text-[12px] text-[var(--m-text-tertiary)]" aria-live="polite">
              {stage === "leave" ? "On emergency leave, Thursday" : "Available, Thursday"}
            </p>
          </div>
          {stage === "working" && <PrimaryButton onClick={() => setStage("leave")}>Add emergency leave</PrimaryButton>}
          {stage === "leave" && <PrimaryButton onClick={() => setStage("back")}>Cancel leave and reinstate</PrimaryButton>}
          {stage === "back" && <PrimaryButton onClick={() => setStage("working")}>Try again</PrimaryButton>}
        </div>
        <div className="mt-5">
          <PanelTitle>Booked patients</PanelTitle>
          <ul className="space-y-1.5">
            {VISITS.map((v) => {
              const st = status(v);
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    aria-pressed={v.id === who}
                    onClick={() => setWho(v.id)}
                    className={cn("flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600", v.id === who ? "border-emerald-500 bg-emerald-50/50" : "border-slate-200 hover:border-slate-300")}
                  >
                    <span>
                      <span className="block text-[13px] font-medium text-[var(--m-text-primary)]">{v.name}</span>
                      <span className="block text-[11px] text-[var(--m-text-tertiary)]">Thursday, {v.time}</span>
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", st.tone)}>{st.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="bg-slate-50 p-4 sm:p-6">
        <PanelTitle>{first}&apos;s WhatsApp</PanelTitle>
        <WhatsAppChat key={who} messages={messages} empty="Add an emergency leave to see the message each patient gets." className="h-80" />
      </div>
    </div>
  );
}
