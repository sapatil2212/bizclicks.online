"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar, Check, CheckCircle2, ChevronDown, Clock,
  Loader2, Mail, Phone, Shield, User, Users, Video, Zap,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* ─── data ──────────────────────────────────────────────────────────── */

const TIME_SLOTS = ["10:00 AM", "11:30 AM", "2:00 PM", "3:30 PM", "5:00 PM"];

const PERKS = [
  { icon: Zap,    label: "Live product walkthrough",       desc: "See every feature demoed on a real account." },
  { icon: Users,  label: "Tailored to your business",      desc: "We focus on the workflows you actually need." },
  { icon: Shield, label: "No commitment required",         desc: "Ask questions, then decide. Zero pressure." },
  { icon: Video,  label: "30-min Google Meet",             desc: "Calendar invite with the Meet link sent right away." },
];

/* ─── reusable portal-based dropdown ───────────────────────────────── */

interface DropdownOption { label: string; value: string; meta?: string }

interface DropdownProps {
  id: string;
  placeholder: string;
  value: string | null;
  icon: React.ReactNode;
  options: DropdownOption[];
  onSelect: (v: string) => void;
  disabled?: boolean;
}

function Dropdown({ id, placeholder, value, icon, options, onSelect, disabled }: DropdownProps) {
  const [open, setOpen]   = useState(false);
  const [pos,  setPos]    = useState<{ top: number; left: number; width: number; up: boolean } | null>(null);
  const triggerRef        = useRef<HTMLButtonElement>(null);
  const listRef           = useRef<HTMLUListElement>(null);
  const selected          = options.find((o) => o.value === value);

  const calcPos = () => {
    if (!triggerRef.current) return;
    const r   = triggerRef.current.getBoundingClientRect();
    const lH  = 220;
    const up  = window.innerHeight - r.bottom < lH + 8;
    setPos({ top: up ? r.top + window.scrollY - lH - 6 : r.bottom + window.scrollY + 6, left: r.left + window.scrollX, width: r.width, up });
  };

  const handleOpen = () => { if (disabled) return; calcPos(); setOpen((v) => !v); };

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey  = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const onDown = (e: MouseEvent) => {
      if (triggerRef.current?.contains(e.target as Node)) return;
      if (listRef.current?.contains(e.target as Node)) return;
      close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !value || !listRef.current) return;
    const idx  = options.findIndex((o) => o.value === value);
    if (idx !== -1) (listRef.current.children[idx] as HTMLElement | undefined)?.scrollIntoView({ block: "nearest" });
  }, [open, value, options]);

  const list = open && pos ? createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit  ={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.97 }}
        transition={{ duration: 0.13 }}
        style={{ position: "absolute", top: pos.top, left: pos.left, width: pos.width, zIndex: 9999 }}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/70"
      >
        <ul ref={listRef} role="listbox" aria-labelledby={id} className="max-h-[220px] overflow-y-auto py-1">
          {options.map((o) => {
            const sel = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={sel}
                onMouseDown={(e) => { e.preventDefault(); onSelect(o.value); setOpen(false); }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-[13px] transition-colors",
                  sel ? "bg-emerald-50 text-emerald-700" : "text-slate-700 hover:bg-slate-50",
                )}
              >
                <span className="flex flex-col">
                  <span className="font-medium leading-tight">{o.label}</span>
                  {o.meta && <span className="text-[11px] leading-tight text-slate-400">{o.meta}</span>}
                </span>
                {sel && <Check className="size-3.5 shrink-0 text-emerald-600" />}
              </li>
            );
          })}
        </ul>
      </motion.div>
    </AnimatePresence>,
    document.body,
  ) : null;

  return (
    <div>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl border px-4 py-3 text-[13px] outline-none transition-all bg-white text-left",
          open ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-slate-200 hover:border-slate-300",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <span className="shrink-0 text-slate-400">{icon}</span>
        <span className={cn("flex-1 truncate", selected ? "font-medium text-slate-900" : "text-slate-400")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {list}
    </div>
  );
}

/* ─── input class ───────────────────────────────────────────────────── */

const inputCls = cn(
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-900 outline-none",
  "placeholder:text-slate-400 transition-all",
  "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20",
  "disabled:opacity-50",
);

/* ─── page ──────────────────────────────────────────────────────────── */

export default function BookDemoPage() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [name,    setName]    = useState("");
  const [email,   setEmail]   = useState("");
  const [phone,   setPhone]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  /* date options */
  const dateOptions = useMemo(() => {
    const list: DropdownOption[] = [];
    const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const SHORT  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const LONG   = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    const cur = new Date();
    if (cur.getHours() >= 17) cur.setDate(cur.getDate() + 1);
    while (list.length < 6) {
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) {
        const d = cur.getDate();
        list.push({
          label: `${DAYS[dow]}, ${SHORT[cur.getMonth()]} ${d}`,
          value: `${DAYS[dow]}, ${SHORT[cur.getMonth()]} ${d}`,
          meta:  `${LONG[cur.getMonth()]} ${d}, ${cur.getFullYear()}`,
        });
      }
      cur.setDate(cur.getDate() + 1);
    }
    return list;
  }, []);

  const timeOptions: DropdownOption[] = TIME_SLOTS.map((s) => ({ label: s, value: s, meta: "India Standard Time (IST)" }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || !name || !email || !phone) {
      setError("Please fill all fields and select a date and time.");
      return;
    }
    setLoading(true); setError(null);
    try {
      const res  = await fetch("/api/book-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, date: selectedDate, time: selectedTime }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? "Booking failed. Please try again.");
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const isComplete = Boolean(name && email && phone && selectedDate && selectedTime);

  /* ── success ── */
  if (success) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-20">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white px-8 py-12 text-center shadow-xl shadow-slate-100">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/25">
            <CheckCircle2 className="size-8 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">You&apos;re booked!</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            A confirmation email has been sent to{" "}
            <span className="font-semibold text-slate-800">{email}</span>.
            <br />
            Your session is on{" "}
            <span className="font-semibold text-emerald-600">{selectedDate}</span> at{" "}
            <span className="font-semibold text-emerald-600">{selectedTime}</span> via Google Meet.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[12px] text-emerald-700">
            <Mail className="size-3.5 shrink-0" />
            Check your inbox for the Google Meet link &amp; calendar invite.
          </div>
          <button
            onClick={() => { setSuccess(false); setSelectedDate(null); setSelectedTime(null); setName(""); setEmail(""); setPhone(""); }}
            className="mt-6 rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Schedule another time
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-12 lg:grid-cols-[1fr_480px] lg:gap-16 lg:items-start">

        {/* ── LEFT: info panel ── */}
        <div className="lg:sticky lg:top-24 space-y-8">

          {/* eyebrow */}
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-600">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
            1-on-1 walkthrough
          </div>

          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.2rem] lg:leading-[1.08]">
              Book a Live{" "}
              <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                Product Demo
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-500">
              Schedule a live screen-share with a specialist. Learn how to configure your Meta WhatsApp Cloud API, test automated workflows, and organise customer conversations.
            </p>
          </div>

          {/* perks */}
          <ul className="space-y-4">
            {PERKS.map((p) => (
              <li key={p.label} className="flex items-start gap-4">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <p.icon className="size-4" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-slate-800">{p.label}</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-slate-500">{p.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          {/* trust badges */}
          <div className="flex flex-wrap gap-2 pt-2">
            {["Official Meta Cloud API", "0% markup on Meta fees", "Live in 30 min"].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-600">
                <Check className="size-3 text-emerald-500" /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* ── RIGHT: form ── */}
        <div className="rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-100/80">

          {/* form header */}
          <div className="border-b border-slate-100 px-7 py-5">
            <h2 className="text-[17px] font-bold text-slate-900">Schedule your session</h2>
            <p className="mt-0.5 text-[12px] text-slate-500">We&apos;ll send a calendar invite immediately after booking.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 px-7 py-6">

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-600">
                {error}
              </div>
            )}

            {/* step 1 */}
            <section className="space-y-3">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                <span className="grid size-4 place-items-center rounded bg-slate-100 text-[9px] font-black text-slate-600">1</span>
                Contact Details
              </p>

              <div className="space-y-1.5">
                <label htmlFor="bd-name" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <User className="size-3.5 text-slate-400" /> Full Name <span className="text-emerald-500">*</span>
                </label>
                <input id="bd-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Smith" className={inputCls} disabled={loading} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="bd-email" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <Mail className="size-3.5 text-slate-400" /> Work Email <span className="text-emerald-500">*</span>
                  </label>
                  <input id="bd-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@company.com" className={inputCls} disabled={loading} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bd-phone" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <Phone className="size-3.5 text-slate-400" /> Phone <span className="text-emerald-500">*</span>
                  </label>
                  <input id="bd-phone" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className={inputCls} disabled={loading} />
                </div>
              </div>
            </section>

            {/* step 2 */}
            <section className="space-y-3">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                <span className="grid size-4 place-items-center rounded bg-slate-100 text-[9px] font-black text-slate-600">2</span>
                Select Date &amp; Time
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="bd-date" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <Calendar className="size-3.5 text-slate-400" /> Date <span className="text-emerald-500">*</span>
                  </label>
                  <Dropdown id="bd-date" placeholder="Pick a date…" value={selectedDate} icon={<Calendar className="size-4" />} options={dateOptions} onSelect={setSelectedDate} disabled={loading} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bd-time" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <Clock className="size-3.5 text-slate-400" /> Time <span className="text-emerald-500">*</span>
                  </label>
                  <Dropdown id="bd-time" placeholder="Pick a time…" value={selectedTime} icon={<Clock className="size-4" />} options={timeOptions} onSelect={setSelectedTime} disabled={loading} />
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <Video className="size-3.5 shrink-0 text-emerald-500" />
                30-min Google Meet · Calendar invite sent to your email
              </div>
            </section>

            {/* footer */}
            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <div className="text-[11px]">
                {selectedDate && selectedTime ? (
                  <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                    <Calendar className="size-3.5" /> {selectedDate} · {selectedTime}
                  </span>
                ) : (
                  <span className="text-slate-400">Select a date and time to continue</span>
                )}
              </div>
              <button
                type="submit"
                disabled={loading || !isComplete}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-bold text-white transition-all",
                  isComplete && !loading
                    ? "bg-emerald-600 shadow-[0_4px_16px_rgba(0,201,117,0.3)] hover:bg-emerald-500 hover:-translate-y-px"
                    : "cursor-not-allowed bg-slate-200 text-slate-400",
                )}
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Booking…" : "Confirm Booking"}
              </button>
            </div>
          </form>

          {/* bottom note */}
          <div className="border-t border-slate-100 px-7 py-4 text-center text-[11px] text-slate-400">
            Already using ChatNexGen?{" "}
            <Link href="/login" className="font-semibold text-emerald-600 hover:text-emerald-500">Log in to your dashboard</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
