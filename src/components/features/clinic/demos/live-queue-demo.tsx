"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { DemoFrame, PanelTitle, PrimaryButton } from "./kit";

type State = "waiting" | "serving" | "done" | "no_show";
interface Token {
  n: number;
  name: string;
  state: State;
}

const START: Token[] = [
  { n: 1, name: "Asha Pawar", state: "done" },
  { n: 2, name: "Rohan More", state: "serving" },
  { n: 3, name: "Kavita Shinde", state: "waiting" },
  { n: 4, name: "Imran Khan", state: "waiting" },
  { n: 5, name: "Neha Deshmukh", state: "waiting" },
  { n: 6, name: "Vikram Jadhav", state: "waiting" },
];
/** The patient whose phone is shown. */
const YOU = 5;
const SLOT_MINUTES = 15;

const LABEL: Record<State, string> = { waiting: "Waiting", serving: "With doctor", done: "Done", no_show: "No-show" };
const BADGE: Record<State, string> = {
  waiting: "bg-amber-50 text-amber-800",
  serving: "bg-emerald-600 text-[#ffffff]",
  done: "bg-slate-100 text-[var(--m-text-tertiary)]",
  no_show: "bg-rose-50 text-rose-700",
};

export default function LiveQueueDemo() {
  const [tokens, setTokens] = useState(START);

  const serving = tokens.find((t) => t.state === "serving") ?? null;
  const waiting = tokens.filter((t) => t.state === "waiting");
  const you = tokens.find((t) => t.n === YOU)?.state ?? "waiting";
  const ahead = waiting.filter((t) => t.n < YOU).length;
  const wait = (ahead + (serving ? 1 : 0)) * SLOT_MINUTES;
  const next = waiting[0]?.n ?? null;

  const set = (n: number, state: State) => setTokens((list) => list.map((t) => (t.n === n ? { ...t, state } : t)));
  /** Sends `n` to the doctor; whoever was inside is done. */
  const call = (n: number | null) =>
    setTokens((list) => list.map((t) => (t.n === n ? { ...t, state: "serving" as const } : t.state === "serving" ? { ...t, state: "done" as const } : t)));

  return (
    <DemoFrame onReset={() => setTokens(START)} className="lg:grid-cols-[1.1fr_1fr]">
      <div className="border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r">
        <PanelTitle aside={<span className="text-[11px] text-[var(--m-text-tertiary)]">Dr. Meera Kulkarni, today</span>}>Reception</PanelTitle>
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {tokens.map((t) => (
            <li key={t.n} className={cn("flex min-h-[52px] items-center gap-3 px-3 py-2 transition-colors", t.state === "serving" && "bg-emerald-50")}>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg text-[13px] font-bold tabular-nums", t.state === "serving" ? "bg-emerald-600 text-[#ffffff]" : "bg-slate-100 text-[var(--m-text-secondary)]")}>{t.n}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium text-[var(--m-text-primary)]">{t.name}</span>
                <span className={cn("inline-block rounded-full px-1.5 text-[10px] font-semibold", BADGE[t.state])}>{LABEL[t.state]}</span>
              </span>
              <span className="flex shrink-0 gap-1">
                {t.state === "waiting" && (
                  <>
                    <RowButton onClick={() => call(t.n)} label={`Call in token ${t.n}`}>
                      Call in
                    </RowButton>
                    <RowButton onClick={() => set(t.n, "no_show")} label={`No-show: token ${t.n}`}>
                      No-show
                    </RowButton>
                  </>
                )}
                {t.state === "no_show" && (
                  <RowButton onClick={() => set(t.n, "waiting")} label={`Back to queue: token ${t.n}`}>
                    Back to queue
                  </RowButton>
                )}
              </span>
            </li>
          ))}
        </ul>
        <PrimaryButton onClick={() => call(next)} disabled={!serving && next === null} className="mt-4 w-full py-2.5">
          {next === null ? (serving ? "Mark as done" : "Queue finished") : serving ? "Done and call next" : "Call next patient"}
        </PrimaryButton>
      </div>

      <div className="space-y-5 bg-slate-50 p-4 sm:p-6">
        <div>
          <PanelTitle>Waiting-room screen</PanelTitle>
          <div className="rounded-xl bg-[#062119] p-5 text-center" aria-live="polite">
            <p className="text-[12px] font-medium text-[#a7f3d0]">Now serving</p>
            <p key={serving?.n ?? 0} className="text-6xl font-bold leading-tight tabular-nums text-[#ffffff] duration-500 animate-in fade-in zoom-in-95 motion-reduce:animate-none">
              {serving?.n ?? "–"}
            </p>
            <p className="text-[12px] text-[#a7f3d0]">Dr. Meera Kulkarni</p>
            <div className="mt-4 flex min-h-10 items-center justify-center gap-2 border-t border-[#ffffff]/15 pt-3 text-[12px] text-[#d1fae5]">
              {waiting.length ? "Next" : "No one waiting"}
              {waiting.slice(0, 3).map((t) => (
                <span key={t.n} className="grid size-7 place-items-center rounded-md bg-[#ffffff]/10 font-semibold tabular-nums text-[#ffffff]">
                  {t.n}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div>
          <PanelTitle>Neha&apos;s phone</PanelTitle>
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-emerald-50 text-center">
              <div>
                <p className="text-[10px] text-emerald-800">You are</p>
                <p className="text-2xl font-bold leading-none text-emerald-700">{YOU}</p>
              </div>
            </div>
            <p className="text-[13px] leading-snug text-[var(--m-text-secondary)]" aria-live="polite">
              {you === "serving" && (
                <>
                  <strong className="block text-emerald-700">It&apos;s your turn</strong>Please go in to see the doctor.
                </>
              )}
              {you === "done" && (
                <>
                  <strong className="block text-[var(--m-text-heading)]">Visit complete</strong>Thank you for coming in.
                </>
              )}
              {you === "no_show" && (
                <>
                  <strong className="block text-rose-700">You missed your turn</strong>Please speak to reception.
                </>
              )}
              {you === "waiting" && (
                <>
                  <strong className="block text-[var(--m-text-heading)]">{ahead === 0 ? "You are next" : `${ahead} ${ahead === 1 ? "patient" : "patients"} ahead of you`}</strong>
                  {wait > 0 ? `About ${wait} minutes to go.` : "Please stay close by."}
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}

function RowButton({ onClick, label, children }: { onClick: () => void; label: string; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[var(--m-text-secondary)] transition-colors hover:border-emerald-500 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-600"
    >
      {children}
    </button>
  );
}
