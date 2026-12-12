"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Calendar, Clock, Video, CheckCircle2, User, Mail, Phone,
  Loader2, Shield, Users, Zap, ChevronDown, Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BookDemoModalProps {
  open: boolean;
  onClose: () => void;
}

const TIME_SLOTS = ["10:00 AM", "11:30 AM", "2:00 PM", "3:30 PM", "5:00 PM"];

const PERKS = [
  { icon: Zap,    text: "Live product walkthrough" },
  { icon: Users,  text: "For your team's exact use case" },
  { icon: Shield, text: "No commitment required" },
];

/* ─────────────────────────────────────────────────────────────
   Reusable dropdown — opens upward if near viewport bottom
───────────────────────────────────────────────────────────── */
interface DropdownProps {
  id: string;
  placeholder: string;
  value: string | null;
  icon: React.ReactNode;
  options: { label: string; value: string; meta?: string }[];
  onSelect: (val: string) => void;
  disabled?: boolean;
}

function Dropdown({ id, placeholder, value, icon, options, onSelect, disabled }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef    = useRef<HTMLUListElement>(null);

  /* position state — recalculated whenever the list opens */
  const [pos, setPos] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null);

  const selected = options.find((o) => o.value === value);

  const calcPos = () => {
    if (!triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const listH = 220; /* max-h of the list */
    const spaceBelow = window.innerHeight - r.bottom;
    const openUp = spaceBelow < listH + 8;
    setPos({
      top:    openUp ? r.top + window.scrollY - listH - 6 : r.bottom + window.scrollY + 6,
      left:   r.left + window.scrollX,
      width:  r.width,
      openUp,
    });
  };

  const handleOpen = () => {
    if (disabled) return;
    calcPos();
    setOpen((v) => !v);
  };

  /* close on outside click / Escape / scroll */
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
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

  /* scroll selected item into view after the list mounts */
  useEffect(() => {
    if (!open || !value || !listRef.current) return;
    const idx = options.findIndex((o) => o.value === value);
    if (idx !== -1) {
      const item = listRef.current.children[idx] as HTMLElement | undefined;
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [open, value, options]);

  const list = open && pos ? createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: pos.openUp ? 6 : -6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit  ={{ opacity: 0, y: pos.openUp ? 6 : -6, scale: 0.97 }}
        transition={{ duration: 0.13 }}
        style={{
          position: "absolute",
          top:   pos.top,
          left:  pos.left,
          width: pos.width,
          zIndex: 99999,
        }}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50"
      >
        <ul
          ref={listRef}
          role="listbox"
          aria-labelledby={id}
          className="max-h-[220px] overflow-y-auto py-1"
        >
          {options.map((o) => {
            const isSelected = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={isSelected}
                onMouseDown={(e) => { e.preventDefault(); onSelect(o.value); setOpen(false); }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-[13px] transition-colors",
                  isSelected ? "bg-emerald-50 text-emerald-700" : "text-slate-700 hover:bg-slate-50",
                )}
              >
                <span className="flex flex-col">
                  <span className="font-medium leading-tight">{o.label}</span>
                  {o.meta && <span className="text-[11px] text-slate-400 leading-tight">{o.meta}</span>}
                </span>
                {isSelected && <Check className="size-3.5 shrink-0 text-emerald-600" />}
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
          "flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] outline-none transition-all",
          "bg-white text-left",
          open  ? "border-emerald-500 ring-2 ring-emerald-500/20"
                : "border-slate-200 hover:border-slate-300",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <span className="shrink-0 text-slate-400">{icon}</span>
        <span className={cn("flex-1 truncate", selected ? "text-slate-900 font-medium" : "text-slate-400")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {list}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Main modal
───────────────────────────────────────────────────────────── */
export function BookDemoModal({ open, onClose }: BookDemoModalProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [name,  setName]  = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  /* ── generate 6 upcoming business days ── */
  const dateOptions = useMemo(() => {
    const list: { label: string; value: string; meta: string }[] = [];
    const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const FULL_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    const cur = new Date();
    if (cur.getHours() >= 17) cur.setDate(cur.getDate() + 1);
    while (list.length < 6) {
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) {
        const mon   = MONTHS[cur.getMonth()];
        const fullM = FULL_MONTHS[cur.getMonth()];
        const d     = cur.getDate();
        const yr    = cur.getFullYear();
        list.push({
          label: `${DAYS[dow]}, ${mon} ${d}`,
          value: `${DAYS[dow]}, ${mon} ${d}`,
          meta:  `${fullM} ${d}, ${yr}`,
        });
      }
      cur.setDate(cur.getDate() + 1);
    }
    return list;
  }, []);

  const timeOptions = TIME_SLOTS.map((s) => ({ label: s, value: s, meta: "India Standard Time (IST)" }));

  const reset = () => {
    setSelectedDate(null); setSelectedTime(null);
    setName(""); setEmail(""); setPhone("");
    setError(null); setSuccess(false);
  };

  const handleClose = () => { onClose(); setTimeout(reset, 300); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || !name || !email || !phone) return;
    setLoading(true); setError(null);
    try {
      const res  = await fetch("/api/book-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, date: selectedDate, time: selectedTime }),
      });
      const data = await res.json() as { error?: string; success?: boolean };
      if (!res.ok || data.error) {
        setError(data.error ?? "Booking failed. Please try again.");
        return;
      }
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const isComplete = Boolean(name && email && phone && selectedDate && selectedTime);

  /* ── portal mount ── */
  const [mounted, setMounted] = useState(false);
  const portalRef = useRef<HTMLElement | null>(null);
  useEffect(() => { portalRef.current = document.body; setMounted(true); }, []);

  /* ── shared input class ── */
  const inputBase = cn(
    "w-full rounded-xl border px-3.5 py-2.5 text-[13px] outline-none transition-all",
    "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400",
    "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20",
    "disabled:opacity-50",
  );

  if (!mounted || !portalRef.current) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="bd"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit  ={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "pointer-events-auto w-full overflow-hidden rounded-2xl",
                "bg-white shadow-[0_24px_64px_rgba(0,0,0,0.18)] ring-1 ring-slate-200",
                success ? "max-w-md" : "max-w-xl",
              )}
            >

              {/* ══ SUCCESS ══ */}
              {success ? (
                <div className="flex flex-col items-center gap-5 px-8 py-12 text-center">
                  <div className="grid size-16 place-items-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/30">
                    <CheckCircle2 className="size-8 text-emerald-500" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-bold text-slate-900">You&apos;re booked!</h3>
                    <p className="text-sm leading-relaxed text-slate-500">
                      A confirmation email has been sent to{" "}
                      <span className="font-semibold text-slate-800">{email}</span>.
                    </p>
                    <p className="text-sm text-slate-500">
                      We&apos;ll meet on{" "}
                      <span className="font-semibold text-emerald-600">{selectedDate}</span>{" "}
                      at{" "}
                      <span className="font-semibold text-emerald-600">{selectedTime}</span>{" "}
                      via Google Meet.
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[12px] text-emerald-700">
                    <Mail className="size-3.5 shrink-0" />
                    Check your inbox for the Google Meet link &amp; calendar invite.
                  </div>
                  <button
                    onClick={handleClose}
                    className="rounded-xl bg-emerald-600 px-7 py-2.5 text-sm font-bold text-white shadow-[0_4px_16px_rgba(0,201,117,0.25)] transition-colors hover:bg-emerald-500"
                  >
                    Done
                  </button>
                </div>
              ) : (

              /* ══ FORM ══ */
              <form onSubmit={handleSubmit}>

                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600">
                      <Video className="size-4 text-white" />
                    </span>
                    <div>
                      <h2 className="text-[15px] font-bold text-slate-900 leading-tight">Book a Product Demo</h2>
                      <p className="text-[11px] text-slate-500 leading-tight">30-min live walkthrough · Google Meet</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Close"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* Perks strip */}
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 border-b border-slate-100 bg-slate-50 px-6 py-2.5">
                  {PERKS.map((p) => (
                    <span key={p.text} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <p.icon className="size-3.5 text-emerald-500" />
                      {p.text}
                    </span>
                  ))}
                </div>

                {/* Body */}
                <div className="space-y-5 px-6 py-5">

                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-600">
                      {error}
                    </div>
                  )}

                  {/* ── 1. Contact Details ── */}
                  <section className="space-y-3">
                    <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      <span className="grid size-4 place-items-center rounded bg-slate-100 text-[9px] font-black text-slate-600">1</span>
                      Contact Details
                    </p>

                    <div className="space-y-1.5">
                      <label htmlFor="demo-name" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                        <User className="size-3.5 text-slate-400" /> Full Name <span className="text-emerald-500">*</span>
                      </label>
                      <input
                        id="demo-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jane Smith"
                        className={inputBase}
                        disabled={loading}
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label htmlFor="demo-email" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                          <Mail className="size-3.5 text-slate-400" /> Work Email <span className="text-emerald-500">*</span>
                        </label>
                        <input
                          id="demo-email"
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="jane@company.com"
                          className={inputBase}
                          disabled={loading}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="demo-phone" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                          <Phone className="size-3.5 text-slate-400" /> Phone <span className="text-emerald-500">*</span>
                        </label>
                        <input
                          id="demo-phone"
                          required
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className={inputBase}
                          disabled={loading}
                        />
                      </div>
                    </div>
                  </section>

                  {/* ── 2. Schedule ── */}
                  <section className="space-y-3">
                    <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      <span className="grid size-4 place-items-center rounded bg-slate-100 text-[9px] font-black text-slate-600">2</span>
                      Select Date &amp; Time
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Date dropdown */}
                      <div className="space-y-1.5">
                        <label htmlFor="demo-date" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                          <Calendar className="size-3.5 text-slate-400" /> Date <span className="text-emerald-500">*</span>
                        </label>
                        <Dropdown
                          id="demo-date"
                          placeholder="Pick a date…"
                          value={selectedDate}
                          icon={<Calendar className="size-4" />}
                          options={dateOptions}
                          onSelect={setSelectedDate}
                          disabled={loading}
                        />
                      </div>

                      {/* Time dropdown */}
                      <div className="space-y-1.5">
                        <label htmlFor="demo-time" className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                          <Clock className="size-3.5 text-slate-400" /> Time <span className="text-emerald-500">*</span>
                        </label>
                        <Dropdown
                          id="demo-time"
                          placeholder="Pick a time…"
                          value={selectedTime}
                          icon={<Clock className="size-4" />}
                          options={timeOptions}
                          onSelect={setSelectedTime}
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* hint */}
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <Video className="size-3.5 shrink-0 text-emerald-500" />
                      30-min Google Meet slot · Calendar invite sent to your email after booking
                    </div>
                  </section>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
                  <div className="text-[11px]">
                    {selectedDate && selectedTime ? (
                      <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                        <Calendar className="size-3.5" />
                        {selectedDate} · {selectedTime}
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
              )}

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    portalRef.current,
  );
}
