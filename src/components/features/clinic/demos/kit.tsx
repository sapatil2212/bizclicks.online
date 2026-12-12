"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CheckCheck, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shared pieces for the clinic feature demos. Everything is sample data held in
 * the browser: nothing is sent anywhere.
 *
 * Dark surfaces use literal hex colours: the site's light theme remaps
 * `bg-slate-900`, `text-white` and similar classes.
 */

export const CLINIC = "Sunrise Clinic";

export function DemoFrame({ children, onReset, className }: { children: ReactNode; onReset?: () => void; className?: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_24px_60px_-20px_rgba(6,78,59,0.25)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2.5">
        <p className="flex items-center gap-2 text-[11px] font-medium text-[var(--m-text-tertiary)]">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden /> Interactive demo with sample data
        </p>
        {onReset && (
          <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold text-[var(--m-text-secondary)] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600">
            <RotateCcw className="size-3" aria-hidden /> Start over
          </button>
        )}
      </div>
      <div className={cn("grid", className)}>{children}</div>
    </div>
  );
}

/** Small heading above one panel of a demo. */
export function PanelTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-6 items-center justify-between gap-2">
      <h3 className="text-[13px] font-semibold text-[var(--m-text-heading)]">{children}</h3>
      {aside}
    </div>
  );
}

export function Chip({ active, disabled, onClick, children, className }: { active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active ?? false}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-400 disabled:line-through",
        active ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-[var(--m-text-secondary)] hover:border-emerald-400",
        className
      )}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ onClick, disabled, children, className }: { onClick: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn("inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-[12px] font-semibold !text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40", className)}
    >
      {children}
    </button>
  );
}

export interface ChatMessage {
  id: string;
  /** "clinic" arrives on the patient's phone; "patient" is what they sent; "note" is a system line. */
  from: "clinic" | "patient" | "note";
  text: string;
  time?: string;
  extra?: ReactNode;
}

/** The customer's WhatsApp chat with the business. Scrolls inside itself, never the page. */
export function WhatsAppChat({ messages, name = CLINIC, typing, empty, className, children }: { messages: ChatMessage[]; name?: string; typing?: boolean; empty?: string; className?: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const last = messages[messages.length - 1]?.id;
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [last, messages.length, typing]);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200">
      <div className="flex items-center gap-2.5 bg-[#075e54] px-3 py-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#25d366] text-[11px] font-bold text-[#053b34]" aria-hidden>{name[0]}</span>
        <span className="text-[12px] font-semibold text-[#ffffff]">{name}</span>
      </div>
      <div ref={box} role="log" aria-live="polite" aria-label="WhatsApp chat" tabIndex={0} className={cn("flex h-80 flex-col gap-2 overflow-y-auto bg-[#efeae2] p-3", className)}>
        {messages.length === 0 && !typing && <p className="m-auto max-w-[200px] text-center text-[11px] leading-relaxed text-[#54656f]">{empty}</p>}
        {messages.map((m) =>
          m.from === "note" ? (
            <p key={m.id} className="mx-auto max-w-[90%] rounded-md bg-[#fff5d6] px-2.5 py-1 text-center text-[11px] text-[#54450f]">{m.text}</p>
          ) : (
            <div key={m.id} className={cn("max-w-[88%] rounded-lg px-2.5 py-1.5 shadow-xs duration-300 animate-in fade-in slide-in-from-bottom-1 motion-reduce:animate-none", m.from === "patient" ? "ml-auto bg-[#d9fdd3]" : "mr-auto bg-[#ffffff]")}>
              {m.extra}
              <p className="whitespace-pre-line break-words text-[12px] leading-snug text-[#111b21]">{m.text}</p>
              {m.time && (
                <p className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-[#667781]">
                  {m.time}
                  {m.from === "patient" && <CheckCheck className="size-3 text-[#53bdeb]" aria-hidden />}
                </p>
              )}
            </div>
          )
        )}
        {typing && (
          <div className="mr-auto flex gap-1 rounded-lg bg-[#ffffff] px-3 py-2.5" role="status" aria-label="Typing">
            {[0, 150, 300].map((d) => (
              <span key={d} className="size-1.5 animate-bounce rounded-full bg-[#8696a0] motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
