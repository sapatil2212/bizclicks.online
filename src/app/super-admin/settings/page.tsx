"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle, ArrowRight, Building2, Copy, FileText, KeyRound, Loader2, LogOut, Plug, RotateCcw, Save, Server, ShieldCheck, UserRound, Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/super-admin/offers/shared";
import { cn } from "@/lib/utils";

/* ── Types and constants ─────────────────────────────────────────── */

type Json = Record<string, unknown>;
interface CmsSettings { site_branding: Json; footer_details: Json }

/** The fields this page edits. They live in the same CMS records as /super-admin/cms. */
const FIELDS = {
  siteName: { record: "site_branding", label: "Product name", max: 60, required: true, placeholder: "bizclicks", hint: "The product name. The site shows it as text, not a logo image." },
  companyName: { record: "footer_details", label: "Company name", max: 120, required: true, placeholder: "SAP DigiTech Solutions", hint: "The business that operates the product, shown in the site footer." },
  copyrightText: { record: "footer_details", label: "Copyright line", max: 160, required: false, placeholder: "© 2026 SAP DigiTech Solutions. All rights reserved.", hint: "Shown at the bottom of every public page." },
} as const;
type FieldKey = keyof typeof FIELDS;
type Form = Record<FieldKey, string>;
const FIELD_KEYS = Object.keys(FIELDS) as FieldKey[];

const SESSION_HOURS = 8; // matches maxAge in /api/super-admin/auth

const SECTIONS = [
  { id: "account", label: "Account", icon: UserRound },
  { id: "brand", label: "Brand and company", icon: Building2 },
  { id: "system", label: "System", icon: Server },
  { id: "related", label: "Related pages", icon: ArrowRight },
] as const;

const RELATED = [
  { href: "/super-admin/cms", title: "CMS & content", text: "Footer text, disclaimer, logos and email (SMTP).", icon: FileText },
  { href: "/super-admin/integrations", title: "Integrations", text: "Razorpay payments and bizclicks's WhatsApp number.", icon: Plug },
  { href: "/super-admin/users", title: "Users & tenants", text: "Accounts, plans and access.", icon: Users },
] as const;

const str = (v: unknown) => (typeof v === "string" ? v : "");
const toForm = (s: CmsSettings): Form =>
  Object.fromEntries(FIELD_KEYS.map((k) => [k, str(s[FIELDS[k].record][k])])) as Form;

function validate(form: Form): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};
  for (const k of FIELD_KEYS) {
    const f = FIELDS[k];
    const v = form[k].trim();
    if (f.required && !v) errors[k] = `${f.label} is required.`;
    else if (v.length > f.max) errors[k] = `Keep it under ${f.max} characters.`;
  }
  return errors;
}

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  } catch {
    toast.error("Could not copy. Select the text and copy it manually.");
  }
}

/* ── Small building blocks ───────────────────────────────────────── */

function Section({ id, icon: Icon, title, description, children, footer }: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-4 overflow-hidden rounded-xl border border-border/70 bg-card">
      <header className="flex items-start gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-sm font-semibold leading-tight">{title}</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p>
        </div>
      </header>
      <div className="px-4 py-4 sm:px-5">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/30 px-4 py-3 sm:px-5">{footer}</div>}
    </section>
  );
}

function InfoRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:justify-end">{children}</div>
    </div>
  );
}

const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="max-w-full truncate rounded-md border border-border/70 bg-muted/50 px-1.5 py-0.5 font-mono text-[12px]">{children}</code>
);

function CopyValue({ value, label }: { value: string; label: string }) {
  return (
    <>
      <Code>{value || "—"}</Code>
      <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0" aria-label={`Copy ${label}`} title={`Copy ${label}`} disabled={!value} onClick={() => void copyText(value, label)}>
        <Copy className="size-3.5" />
      </Button>
    </>
  );
}

/**
 * Highlights the last section whose top has scrolled past the top of the
 * admin shell's scroll area (its <main>), or the last one at the very bottom.
 */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string>(ids[0]);
  useEffect(() => {
    const first = document.getElementById(ids[0]);
    const scroller = first?.closest("main");
    if (!scroller) return;
    const update = () => {
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
      if (atBottom) return setActive(ids[ids.length - 1]);
      const line = scroller.getBoundingClientRect().top + 96;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [ids]);
  return active;
}

/* ── Page ────────────────────────────────────────────────────────── */

export default function SuperAdminSettingsPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  const [settings, setSettings] = useState<CmsSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<Form>({ siteName: "", companyName: "", copyrightText: "" });
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const sectionIds = useMemo(() => SECTIONS.map((s) => s.id), []);
  const activeSection = useActiveSection(sectionIds);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/super-admin/cms/settings", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as (CmsSettings & { error?: string }) | null;
      if (!res.ok || !data) throw new Error(data?.error || `Could not load settings (HTTP ${res.status}).`);
      const next = { site_branding: data.site_branding ?? {}, footer_details: data.footer_details ?? {} };
      setSettings(next);
      setForm(toForm(next));
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    void load();
    fetch("/api/super-admin/auth", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { email?: string } | null) => setAdmin(d?.email ?? null))
      .catch(() => {});
  }, [load]);

  const saved = useMemo(() => (settings ? toForm(settings) : null), [settings]);
  const dirtyKeys = useMemo(() => (saved ? FIELD_KEYS.filter((k) => form[k].trim() !== saved[k].trim()) : []), [form, saved]);
  const dirty = dirtyKeys.length > 0;
  const errors = useMemo(() => validate(form), [form]);
  const hasErrors = Object.keys(errors).length > 0;

  const save = useCallback(async () => {
    if (!settings || !dirty || saving) return;
    if (hasErrors) {
      setShowErrors(true);
      toast.error("Fix the highlighted fields first.");
      return;
    }
    setSaving(true);
    try {
      // Send only the records that changed, merged into what is stored, so other CMS fields are kept.
      const body: Partial<CmsSettings> = {};
      for (const k of dirtyKeys) {
        const rec = FIELDS[k].record;
        body[rec] = { ...(body[rec] ?? settings[rec]), [k]: form[k].trim() };
      }
      const res = await fetch("/api/super-admin/cms/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || `Save failed (HTTP ${res.status}).`);
      const next = { ...settings, ...body } as CmsSettings;
      setSettings(next);
      setForm(toForm(next));
      setShowErrors(false);
      toast.success("Settings saved. The public site updates within a minute.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }, [settings, dirty, saving, hasErrors, dirtyKeys, form]);

  const discard = () => {
    if (saved) setForm(saved);
    setShowErrors(false);
  };

  // Ctrl/Cmd+S saves; leaving with unsaved edits asks first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [save, dirty]);

  const signOut = async () => {
    setSigningOut(true);
    await fetch("/api/super-admin/auth", { method: "DELETE" }).catch(() => {});
    router.replace("/super-admin/login");
  };

  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const initial = admin?.charAt(0).toUpperCase() ?? "A";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Your admin account, the brand shown on the public site, and system details.</p>
        </div>
        {dirty && (
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-amber-700 dark:text-amber-400" role="status">
            <span className="size-1.5 rounded-full bg-amber-500" /> Unsaved changes
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Section navigation */}
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-0 space-y-0.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goTo(s.id)}
                  aria-current={activeSection === s.id ? "true" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors",
                    activeSection === s.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <s.icon className="size-3.5 shrink-0" /> {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 max-w-3xl space-y-5">
          {/* Account */}
          <Section
            id="account"
            icon={UserRound}
            title="Account"
            description="Who is signed in to this admin panel and how sign-in works."
            footer={
              <>
                <p className="text-[11px] text-muted-foreground">Signing out ends this session on this browser.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void signOut()} disabled={signingOut} className="text-destructive hover:text-destructive">
                  {signingOut ? <Loader2 className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />} Sign out
                </Button>
              </>
            }
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{initial}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{admin ?? "Super admin"}</p>
                <p className="flex items-center gap-1 text-[12px] text-muted-foreground"><ShieldCheck className="size-3.5 text-primary" /> Full access to every tenant</p>
              </div>
              <span className="ml-auto"><Pill tone="green">Signed in</Pill></span>
            </div>
            <div className="divide-y divide-border/70">
              <InfoRow label="Sign-in email and password" hint="Set on the server. To change them, edit these variables and restart the app.">
                <Code>SUPER_ADMIN_USERNAME</Code>
                <Code>SUPER_ADMIN_PASSWORD</Code>
              </InfoRow>
              <InfoRow label="Session length" hint="You are signed out automatically after this.">
                <span className="text-[13px] font-medium tabular-nums">{SESSION_HOURS} hours</span>
              </InfoRow>
              <InfoRow label="Login protection" hint="Repeated wrong passwords are slowed down.">
                <span className="text-[13px] font-medium">10 attempts a minute</span>
              </InfoRow>
            </div>
          </Section>

          {/* Brand and company */}
          <Section
            id="brand"
            icon={Building2}
            title="Brand and company"
            description="Names shown in the footer of the public website. Changes go live within a minute of saving."
            footer={
              settings && (
                <>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <KeyRound className="size-3" /> Press <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">Ctrl</kbd>+<kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">S</kbd> to save
                  </p>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={discard} disabled={!dirty || saving}>
                      <RotateCcw className="size-3.5" /> Discard
                    </Button>
                    <Button type="button" size="sm" onClick={() => void save()} disabled={!dirty || saving}>
                      {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {saving ? "Saving…" : "Save changes"}
                    </Button>
                  </div>
                </>
              )
            }
          >
            {loadError ? (
              <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-[13px]">
                <AlertCircle className="size-4 shrink-0 text-destructive" />
                <span className="min-w-0 flex-1">{loadError}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => void load()}>Try again</Button>
              </div>
            ) : !settings ? (
              <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading settings">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={cn("space-y-1.5", i === 2 && "sm:col-span-2")}>
                    <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                    <div className="h-8 animate-pulse rounded-lg bg-muted" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                <form
                  className="grid gap-4 sm:grid-cols-2"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    void save();
                  }}
                >
                  {FIELD_KEYS.map((k) => {
                    const f = FIELDS[k];
                    const err = showErrors || form[k] !== saved?.[k] ? errors[k] : undefined;
                    const id = `field-${k}`;
                    return (
                      <div key={k} className={cn("space-y-1", k === "copyrightText" && "sm:col-span-2")}>
                        <div className="flex items-baseline justify-between gap-2">
                          <label htmlFor={id} className="text-[12px] font-medium">
                            {f.label}
                            {f.required && <span className="text-destructive"> *</span>}
                          </label>
                          <span className={cn("text-[10px] tabular-nums", form[k].length > f.max ? "text-destructive" : "text-muted-foreground")}>{form[k].length}/{f.max}</span>
                        </div>
                        <Input
                          id={id}
                          value={form[k]}
                          placeholder={f.placeholder}
                          onChange={(e) => setForm((prev) => ({ ...prev, [k]: e.target.value }))}
                          aria-invalid={err ? true : undefined}
                          aria-describedby={`${id}-hint`}
                          className="h-9 text-[13px] md:text-[13px]"
                        />
                        <p id={`${id}-hint`} className={cn("text-[11px]", err ? "text-destructive" : "text-muted-foreground")}>{err ?? f.hint}</p>
                      </div>
                    );
                  })}
                  <button type="submit" hidden aria-hidden tabIndex={-1} />
                </form>

                {/* Live preview of the footer line */}
                <div>
                  <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Footer preview</p>
                  <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3">
                    <p className="text-[13px] font-semibold">{form.siteName.trim() || FIELDS.siteName.placeholder}</p>
                    <p className="text-[11px] text-muted-foreground">{form.companyName.trim() || FIELDS.companyName.placeholder}</p>
                    <p className="mt-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">{form.copyrightText.trim() || "No copyright line"}</p>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    The legal pages (Privacy, Terms, Data deletion) name the company in their text. Ask a developer to update those when the company name changes.
                  </p>
                </div>
              </div>
            )}
          </Section>

          {/* System */}
          <Section id="system" icon={Server} title="System" description="Read-only details, handy when setting up webhooks, support or a new server.">
            <div className="divide-y divide-border/70">
              <InfoRow label="Site address" hint="Where this app is running now.">
                <CopyValue value={origin} label="Site address" />
              </InfoRow>
              <InfoRow label="Admin panel">
                <CopyValue value={origin ? `${origin}/super-admin` : ""} label="Admin panel address" />
              </InfoRow>
              <InfoRow label="Admin API prefix">
                <CopyValue value="/api/super-admin" label="Admin API prefix" />
              </InfoRow>
              <InfoRow label="Session cookie" hint="HTTP-only, so page scripts cannot read it.">
                <CopyValue value="super_admin_session" label="Session cookie name" />
              </InfoRow>
            </div>
          </Section>

          {/* Related */}
          <Section id="related" icon={ArrowRight} title="Related pages" description="Other settings live where they are used.">
            <div className="grid gap-2 sm:grid-cols-3">
              {RELATED.map((r) => (
                <Link
                  key={r.href}
                  href={r.href}
                  className="group flex flex-col gap-1 rounded-lg border border-border/70 p-3 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <span className="flex items-center gap-1.5 text-[13px] font-medium">
                    <r.icon className="size-3.5 text-primary" /> {r.title}
                    <ArrowRight className="ml-auto size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="text-[11px] text-muted-foreground">{r.text}</span>
                </Link>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
