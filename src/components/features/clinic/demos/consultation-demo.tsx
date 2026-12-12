"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, Mic, PenLine, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DemoFrame, PanelTitle, PrimaryButton } from "./kit";

const TRANSCRIPT: { who: "Doctor" | "Patient"; text: string }[] = [
  { who: "Doctor", text: "Neha, how long have you had the fever?" },
  { who: "Patient", text: "Do din se bukhar hai, aur naak beh rahi hai." },
  { who: "Doctor", text: "Looks like a viral cold. Paracetamol 650, twice a day after food, three days." },
  { who: "Doctor", text: "Cetirizine at night for five days. Amoxicillin only if needed." },
  { who: "Doctor", text: "Rest, plenty of water, and see me after five days." },
];

interface Line {
  id: string;
  kind: "Diagnosis" | "Medicine" | "Advice";
  text: string;
  detail: string;
  warning?: string;
}
const DRAFT: Line[] = [
  { id: "dx", kind: "Diagnosis", text: "Viral upper respiratory infection", detail: "From the dictation" },
  { id: "para", kind: "Medicine", text: "Paracetamol 650 mg", detail: "1-0-1, after food, 3 days" },
  { id: "cet", kind: "Medicine", text: "Cetirizine 10 mg", detail: "0-0-1, 5 days" },
  { id: "amox", kind: "Medicine", text: "Amoxicillin 500 mg", detail: "Only if needed", warning: "Possible match with the patient's recorded allergies" },
  { id: "adv", kind: "Advice", text: "Rest and plenty of water", detail: "Follow-up after 5 days" },
];

type Phase = "idle" | "listening" | "review" | "signed";
type Decision = "confirmed" | "removed";

export default function ConsultationDemo() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState(0);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});

  useEffect(() => {
    if (phase !== "listening") return;
    const t = setTimeout(() => (heard < TRANSCRIPT.length ? setHeard(heard + 1) : setPhase("review")), heard === 0 ? 500 : 1300);
    return () => clearTimeout(t);
  }, [phase, heard]);

  const reset = () => {
    setPhase("idle");
    setHeard(0);
    setDecisions({});
  };
  const decide = (id: string, d: Decision) => setDecisions((all) => ({ ...all, [id]: d }));

  const pending = DRAFT.filter((l) => !decisions[l.id]).length;
  const kept = DRAFT.filter((l) => decisions[l.id] === "confirmed");
  const canSign = pending === 0 && kept.some((l) => l.kind !== "Advice");
  const drafted = phase === "review" || phase === "signed";

  return (
    <DemoFrame onReset={reset} className="lg:grid-cols-[1fr_1.25fr]">
      <div className="space-y-4 border-b border-slate-200 bg-slate-50 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[13px] font-semibold text-[var(--m-text-heading)]">Neha Deshmukh</p>
          <p className="text-[11px] text-[var(--m-text-tertiary)]">Female, 32 years. Came in with fever and a cold.</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700">
            <AlertTriangle className="size-3.5" aria-hidden /> Allergic to amoxicillin
          </p>
        </div>

        <div>
          <PanelTitle
            aside={
              phase === "listening" ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
                  <span className="size-2 animate-pulse rounded-full bg-rose-600 motion-reduce:animate-none" aria-hidden /> Listening
                </span>
              ) : undefined
            }
          >
            Dictation
          </PanelTitle>
          <div className="min-h-64 rounded-xl border border-slate-200 bg-white p-3" aria-live="polite">
            {phase === "idle" ? (
              <div className="grid min-h-56 place-items-center text-center">
                <div>
                  <button type="button" onClick={() => setPhase("listening")} aria-label="Start dictation" className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-600 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 motion-reduce:transition-none">
                    <Mic className="size-6 text-[#ffffff]" aria-hidden />
                  </button>
                  <p className="mt-3 text-[13px] font-semibold text-[var(--m-text-heading)]">Start dictation</p>
                  <p className="mt-0.5 max-w-[220px] text-[11px] leading-relaxed text-[var(--m-text-tertiary)]">This plays a sample conversation. Your microphone is not used.</p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {TRANSCRIPT.slice(0, phase === "listening" ? heard : undefined).map((l) => (
                  <li key={l.text} className="text-[12px] leading-snug text-[var(--m-text-secondary)] duration-300 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
                    <span className={cn("font-semibold", l.who === "Doctor" ? "text-emerald-700" : "text-[var(--m-text-heading)]")}>{l.who}:</span> {l.text}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {phase === "listening" && (
            <button type="button" onClick={() => setPhase("review")} className="mt-2 text-[11px] font-semibold text-emerald-700 underline underline-offset-2">
              Skip to the draft
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <PanelTitle aside={drafted && phase !== "signed" ? <span className="text-[11px] text-[var(--m-text-tertiary)]">Drafted by AI</span> : undefined}>Prescription</PanelTitle>
        {!drafted && (
          <div className="grid min-h-80 place-items-center rounded-xl border border-dashed border-slate-300 p-6 text-center">
            <p className="max-w-[240px] text-[12px] leading-relaxed text-[var(--m-text-tertiary)]">{phase === "idle" ? "The draft appears here after the dictation." : "Writing the draft…"}</p>
          </div>
        )}
        {phase === "review" && (
          <>
            <ul className="space-y-2">
              {DRAFT.map((l) => {
                const d = decisions[l.id];
                return (
                  <li
                    key={l.id}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3 transition-colors",
                      d === "confirmed" && "border-emerald-300 bg-emerald-50",
                      d === "removed" && "border-slate-200 bg-slate-50",
                      !d && (l.warning ? "border-rose-300 bg-rose-50" : "border-amber-200 bg-amber-50/60")
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium text-[var(--m-text-tertiary)]">{l.kind}</p>
                      <p className={cn("text-[13px] font-semibold text-[var(--m-text-heading)]", d === "removed" && "line-through opacity-50")}>{l.text}</p>
                      <p className={cn("text-[11px] text-[var(--m-text-secondary)]", d === "removed" && "opacity-50")}>{l.detail}</p>
                      {l.warning && !d && (
                        <p className="mt-1 flex items-start gap-1 text-[11px] font-semibold text-rose-700">
                          <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden /> {l.warning}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <IconButton label={`Confirm ${l.text}`} active={d === "confirmed"} onClick={() => decide(l.id, "confirmed")}>
                        <Check className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton label={`Remove ${l.text}`} active={d === "removed"} danger onClick={() => decide(l.id, "removed")}>
                        <X className="size-4" aria-hidden />
                      </IconButton>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--m-text-secondary)]" aria-live="polite">
                {pending > 0 ? `${pending} ${pending === 1 ? "line still needs" : "lines still need"} your confirmation.` : canSign ? "All lines checked." : "Keep at least one diagnosis or medicine."}
              </p>
              <PrimaryButton onClick={() => setPhase("signed")} disabled={!canSign}>
                <PenLine className="size-3.5" aria-hidden /> Finalize and sign
              </PrimaryButton>
            </div>
          </>
        )}
        {phase === "signed" && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5" role="status">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-emerald-800">
              <span className="grid size-6 place-items-center rounded-full bg-emerald-600">
                <Check className="size-3.5 text-[#ffffff]" aria-hidden />
              </span>
              Signed and sent on WhatsApp
            </p>
            <ul className="mt-4 divide-y divide-emerald-200 border-y border-emerald-200">
              {kept.map((l) => (
                <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                  <span className="text-[13px] font-medium text-[var(--m-text-heading)]">{l.text}</span>
                  <span className="text-[11px] text-[var(--m-text-secondary)]">{l.detail}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] leading-relaxed text-[var(--m-text-secondary)]">Neha gets a PDF with the clinic&apos;s logo and the doctor&apos;s signature. You confirmed every line on it.</p>
          </div>
        )}
      </div>
    </DemoFrame>
  );
}

function IconButton({ label, active, danger, onClick, children }: { label: string; active: boolean; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600",
        active ? (danger ? "border-slate-500 bg-slate-500 text-[#ffffff]" : "border-emerald-600 bg-emerald-600 text-[#ffffff]") : "border-slate-300 bg-white text-[var(--m-text-secondary)] hover:border-emerald-500"
      )}
    >
      {children}
    </button>
  );
}
