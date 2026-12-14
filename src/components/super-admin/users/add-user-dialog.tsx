"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CalendarClock, Check, CreditCard, Eye, EyeOff, IndianRupee, Loader2, Mail, UserPlus, Wand2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CategoryPicker } from "@/components/auth/category-picker";
import { api } from "@/lib/campaigns/api";
import { formatPaise, PLANS } from "@/lib/billing/plans";
import { OTHER_CATEGORY, otherBusinessType } from "@/lib/business/terminology";
import { cn } from "@/lib/utils";

/** Same limits and messages as /signup. */
const MIN_PASSWORD = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MODES = [
  { id: "upi", label: "UPI" },
  { id: "cash", label: "Cash" },
  { id: "card", label: "Card" },
  { id: "other", label: "Other (specify)" },
] as const;
type Mode = (typeof MODES)[number]["id"];

const TERMS = [
  { months: 1, label: "1 month" },
  { months: 3, label: "3 months" },
  { months: 6, label: "6 months" },
  { months: 12, label: "1 year" },
];

/** YYYY-MM-DD in India time, `months` from today. */
function istDate(months = 0): string {
  const d = new Date(Date.now() + 5.5 * 3_600_000);
  if (months) d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
const fmtDay = (ymd: string) => (ymd ? new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

type FieldKey =
  | "fullName" | "email" | "phoneNumber" | "businessCategory" | "otherCategory" | "password" | "confirmPassword"
  | "plan" | "expiresOn" | "amount" | "mode" | "modeOther" | "reference" | "paidOn";

/** Server field paths → form fields. */
const SERVER_FIELD: Record<string, FieldKey> = {
  fullName: "fullName", email: "email", phoneNumber: "phoneNumber", businessType: "businessCategory", password: "password", plan: "plan", expiresOn: "expiresOn",
  "payment.amount": "amount", "payment.mode": "mode", "payment.modeOther": "modeOther", "payment.reference": "reference", "payment.paidOn": "paidOn",
};

const randomPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
};

function Field({ label, htmlFor, error, hint, children, className }: { label: React.ReactNode; htmlFor: string; error?: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={htmlFor} className="text-[12px] font-medium">{label}</label>
      <div className="relative">{children}</div>
      {error ? <p id={`${htmlFor}-error`} role="alert" className="text-[11px] font-medium text-destructive">{error}</p> : hint ? <div className="text-[11px] text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

const inputCls = "h-9 text-[13px] md:text-[13px]";

/**
 * Super Admin → Users & tenants → Add user. The account details are the same
 * as /signup; the admin also picks the plan, the subscription expiry date and
 * records the payment collected offline (UPI, cash, card or another mode).
 */
export function AddUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [businessCategory, setBusinessCategory] = useState("");
  const [otherCategory, setOtherCategory] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [planId, setPlanId] = useState<string>((PLANS.find((p) => p.popular) ?? PLANS[0]).id);
  const plan = PLANS.find((p) => p.id === planId)!;
  const [expiresOn, setExpiresOn] = useState(istDate(1));
  const [amount, setAmount] = useState(plan.pricePaise ? String(plan.pricePaise / 100) : "");
  const [amountTouched, setAmountTouched] = useState(false);
  const [mode, setMode] = useState<Mode>("upi");
  const [modeOther, setModeOther] = useState("");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(istDate());
  const [sendWelcome, setSendWelcome] = useState(true);

  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isOther = businessCategory === OTHER_CATEGORY;
  const strength = password.length >= 12 ? 3 : password.length >= MIN_PASSWORD ? 2 : password.length > 0 ? 1 : 0;
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const amountNum = Number(amount || 0);
  const today = istDate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const choosePlan = (id: string) => {
    setPlanId(id);
    const p = PLANS.find((x) => x.id === id);
    // Follow the plan price until the admin types an amount.
    if (!amountTouched) setAmount(p?.pricePaise ? String(p.pricePaise / 100) : "");
  };

  const clear = (k: FieldKey) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }));

  const termActive = useMemo(() => TERMS.find((t) => istDate(t.months) === expiresOn)?.months ?? null, [expiresOn]);

  const validate = () => {
    const e: Partial<Record<FieldKey, string>> = {};
    if (fullName.trim().length < 2) e.fullName = "Enter the full name.";
    if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email.";
    if (phoneNumber.replace(/\D/g, "").length < 8) e.phoneNumber = "Enter the mobile number.";
    if (!businessCategory) e.businessCategory = "Choose the business category.";
    else if (isOther && otherCategory.trim().length < 2) e.otherCategory = "Enter the business category.";
    if (!password) e.password = "Create a password.";
    else if (password.length < MIN_PASSWORD) e.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (!confirmPassword) e.confirmPassword = "Re-enter the password.";
    else if (password !== confirmPassword) e.confirmPassword = "Passwords don't match.";
    if (!expiresOn) e.expiresOn = "Pick the expiry date.";
    else if (expiresOn < today) e.expiresOn = "The expiry date cannot be in the past.";
    if (amount === "" || Number.isNaN(amountNum) || amountNum < 0) e.amount = "Enter the amount received (0 if free).";
    if (amountNum > 0) {
      if (mode === "other" && modeOther.trim().length < 2) e.modeOther = "Specify the mode of payment.";
      if (!paidOn) e.paidOn = "Pick the payment date.";
      else if (paidOn > today) e.paidOn = "The payment date cannot be in the future.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSaving(true);
    try {
      await api("/api/super-admin/accounts", {
        method: "POST",
        json: {
          fullName: fullName.trim(),
          email: email.trim(),
          phoneNumber: phoneNumber.trim(),
          businessType: isOther ? otherBusinessType(otherCategory) : businessCategory,
          password,
          plan: planId,
          expiresOn,
          payment: { amount: amountNum, mode, modeOther: mode === "other" ? modeOther.trim() : "", reference: reference.trim(), paidOn: paidOn || today },
          sendWelcome,
        },
      });
      toast.success(`${fullName.trim()}'s account is ready${amountNum > 0 ? " and the payment is recorded" : ""}.`);
      onCreated();
      onClose();
    } catch (e) {
      const details = (e as { details?: { field?: string; issues?: Array<{ path?: string | Array<string | number> }> } }).details;
      const rawPath = details?.field ?? details?.issues?.[0]?.path;
      const path = Array.isArray(rawPath) ? rawPath.join(".") : rawPath;
      const key = path ? SERVER_FIELD[path] : undefined;
      if (key) setErrors((x) => ({ ...x, [key]: (e as Error).message }));
      else setFormError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const err = (k: FieldKey) => errors[k];
  const aria = (k: FieldKey) => ({ "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="add-user-title">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => !saving && onClose()} />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.18 }}
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div>
            <h2 id="add-user-title" className="flex items-center gap-2 text-base font-semibold"><UserPlus className="size-4 text-primary" /> Add a tenant account</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">Same details as the signup form. The account is active straight away until the expiry date you pick.</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-4" /></button>
        </div>

        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
            {formError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{formError}</p>}

            {/* 1. Account details: same as /signup */}
            <section className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Account details</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name" htmlFor="fullName" error={err("fullName")}>
                  <Input id="fullName" value={fullName} onChange={(e) => { setFullName(e.target.value); clear("fullName"); }} placeholder="Their name" autoComplete="off" autoFocus className={inputCls} {...aria("fullName")} />
                </Field>
                <Field label="Work email" htmlFor="email" error={err("email")} hint="They log in with this email.">
                  <Input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); clear("email"); }} placeholder="name@company.com" autoComplete="off" className={inputCls} {...aria("email")} />
                </Field>
                <Field label="Mobile number" htmlFor="phoneNumber" error={err("phoneNumber")} hint="Used for the WhatsApp welcome message.">
                  <Input id="phoneNumber" type="tel" inputMode="tel" value={phoneNumber} onChange={(e) => { setPhoneNumber(e.target.value); clear("phoneNumber"); }} placeholder="+91 98765 43210" autoComplete="off" className={inputCls} {...aria("phoneNumber")} />
                </Field>
                <Field label="Business category" htmlFor="businessCategory" error={err("businessCategory")}>
                  <CategoryPicker id="businessCategory" value={businessCategory} onChange={(v) => { setBusinessCategory(v); clear("businessCategory"); }} triggerClassName={cn("flex h-9 w-full items-center rounded-lg border border-input bg-background px-3 text-left text-[13px]", err("businessCategory") && "border-destructive")} />
                </Field>
                {isOther && (
                  <Field label="Their business category" htmlFor="otherCategory" error={err("otherCategory")} className="sm:col-span-2">
                    <Input id="otherCategory" value={otherCategory} onChange={(e) => { setOtherCategory(e.target.value); clear("otherCategory"); }} maxLength={80} placeholder="e.g. Event planning, Interior design" className={inputCls} {...aria("otherCategory")} />
                  </Field>
                )}
                <Field
                  label={<span className="flex items-center justify-between">Password <button type="button" onClick={() => { const p = randomPassword(); setPassword(p); setConfirmPassword(p); setShowPassword(true); clear("password"); clear("confirmPassword"); }} className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"><Wand2 className="size-3" /> Generate</button></span>}
                  htmlFor="password"
                  error={err("password")}
                  hint={strength > 0 ? (
                    <span className="flex items-center gap-1.5">
                      <span className="flex flex-1 gap-1">{[1, 2, 3].map((n) => <span key={n} className={cn("h-1 flex-1 rounded-full", strength >= n ? ["bg-rose-500", "bg-amber-500", "bg-emerald-500"][strength - 1] : "bg-muted")} />)}</span>
                      <span>{strength === 3 ? "Strong" : strength === 2 ? "Good" : `${MIN_PASSWORD - password.length} more`}</span>
                    </span>
                  ) : `At least ${MIN_PASSWORD} characters. Share it with them securely.`}
                >
                  <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); clear("password"); }} placeholder={`At least ${MIN_PASSWORD} characters`} autoComplete="new-password" className={cn(inputCls, "pr-9 font-mono")} {...aria("password")} />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button>
                </Field>
                <Field label="Confirm password" htmlFor="confirmPassword" error={err("confirmPassword") ?? (mismatch ? "Passwords don't match." : undefined)}>
                  <Input id="confirmPassword" type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); clear("confirmPassword"); }} placeholder="Re-enter password" autoComplete="new-password" className={cn(inputCls, "font-mono")} aria-invalid={mismatch || Boolean(errors.confirmPassword)} />
                </Field>
              </div>
            </section>

            {/* 2. Plan */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Plan</h3>
              <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Plan">
                {PLANS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={planId === p.id}
                    onClick={() => choosePlan(p.id)}
                    className={cn("rounded-xl border px-3 py-2 text-left transition-colors", planId === p.id ? "border-primary/60 bg-primary/5 ring-1 ring-primary/30" : "border-border/70 hover:border-primary/40")}
                  >
                    <span className="flex items-center justify-between gap-1 text-[13px] font-semibold">{p.name}{planId === p.id && <Check className="size-3.5 text-primary" />}</span>
                    <span className="block text-[11px] text-muted-foreground">{p.pricePaise ? `${p.price}${p.period}` : "Quoted price"}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Subscription and payment */}
            <section className="space-y-3 rounded-xl border border-border/70 bg-muted/30 p-3">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"><CreditCard className="size-3.5" /> Subscription &amp; payment</h3>

              <Field label="Plan expiry date" htmlFor="expiresOn" error={err("expiresOn")} hint={expiresOn ? `Active until the end of ${fmtDay(expiresOn)}.` : undefined}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Input id="expiresOn" type="date" value={expiresOn} min={today} onChange={(e) => { setExpiresOn(e.target.value); clear("expiresOn"); }} className={cn(inputCls, "w-[170px]")} {...aria("expiresOn")} />
                  {TERMS.map((t) => (
                    <button key={t.months} type="button" onClick={() => { setExpiresOn(istDate(t.months)); clear("expiresOn"); }} className={cn("h-7 rounded-full border px-2.5 text-[11px] font-medium", termActive === t.months ? "border-primary bg-primary/10 text-primary" : "border-border/70 text-muted-foreground hover:bg-accent")}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Amount received (₹)" htmlFor="amount" error={err("amount")} hint={amountNum === 0 && amount !== "" ? "₹0: complimentary, no payment is recorded." : plan.pricePaise ? `${plan.name} list price ${formatPaise(plan.pricePaise)}.` : "Custom plan: enter the agreed amount."}>
                  <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input id="amount" type="number" inputMode="decimal" min={0} step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setAmountTouched(true); clear("amount"); }} className={cn(inputCls, "pl-8 tabular-nums")} {...aria("amount")} />
                </Field>
                <Field label="Payment collected via" htmlFor="mode" error={err("mode")}>
                  <select id="mode" value={mode} onChange={(e) => { setMode(e.target.value as Mode); clear("modeOther"); }} disabled={amountNum === 0} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50">
                    {MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </Field>
                {mode === "other" && amountNum > 0 && (
                  <Field label="Specify mode of payment" htmlFor="modeOther" error={err("modeOther")} className="sm:col-span-2">
                    <Input id="modeOther" value={modeOther} onChange={(e) => { setModeOther(e.target.value); clear("modeOther"); }} maxLength={30} placeholder="e.g. Bank transfer (NEFT), Cheque" className={inputCls} {...aria("modeOther")} />
                  </Field>
                )}
                {amountNum > 0 && (
                  <>
                    <Field label="Reference / transaction ID (optional)" htmlFor="reference" error={err("reference")} hint="UPI ref no., card slip or receipt number.">
                      <Input id="reference" value={reference} onChange={(e) => { setReference(e.target.value); clear("reference"); }} maxLength={64} placeholder="e.g. 431245678901" className={cn(inputCls, "font-mono")} {...aria("reference")} />
                    </Field>
                    <Field label="Payment received on" htmlFor="paidOn" error={err("paidOn")}>
                      <Input id="paidOn" type="date" value={paidOn} max={today} onChange={(e) => { setPaidOn(e.target.value); clear("paidOn"); }} className={inputCls} {...aria("paidOn")} />
                    </Field>
                  </>
                )}
              </div>
            </section>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border/70 px-3 py-2.5">
              <input type="checkbox" checked={sendWelcome} onChange={(e) => setSendWelcome(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
              <span>
                <span className="flex items-center gap-1.5 text-[13px] font-medium"><Mail className="size-3.5 text-primary" /> Send the welcome email and WhatsApp message</span>
                <span className="block text-[11px] text-muted-foreground">Login link{amountNum > 0 ? " and the invoice PDF" : ""} by email; WhatsApp welcome if it is set to send on activation. The password is not sent.</span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/30 px-5 py-3">
            <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <CalendarClock className="size-3.5" /> {plan.name} · until {fmtDay(expiresOn)} · {amountNum > 0 ? formatPaise(Math.round(amountNum * 100)) : "complimentary"}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
              <Button type="submit" size="sm" className="gap-1.5" disabled={saving}>
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <UserPlus className="size-3.5" />} {saving ? "Creating…" : "Create account"}
              </Button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
