"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Clock, ExternalLink, FileText, Loader2, Phone, Plus, RefreshCw, Reply, Send, Sparkles, Trash2, X, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { api } from "@/lib/campaigns/api";
import { cn } from "@/lib/utils";
import { Field, inputCls, Pill, selectCls } from "@/components/super-admin/offers/shared";

/** Same name as WELCOME_TEMPLATE_NAME in platform-whatsapp.service. */
const WELCOME_NAME = "chatnexgen_welcome";

interface LibraryTemplate {
  id: string;
  name: string;
  language: string;
  category: string;
  status: string;
  rejectedReason: string | null;
  header: string | null;
  headerFormat: string | null;
  body: string | null;
  footer: string | null;
  buttons: Array<{ type: string; text: string | null; url: string | null; phone: string | null }>;
  usedForWelcome: boolean;
}

type DraftButton = { type: "URL"; text: string; url: string; example: string } | { type: "QUICK_REPLY"; text: string } | { type: "PHONE_NUMBER"; text: string; phone: string };

interface Draft {
  name: string;
  language: string;
  category: "UTILITY" | "MARKETING";
  headerText: string;
  headerExample: string;
  body: string;
  bodyExamples: string[];
  footer: string;
  buttons: DraftButton[];
}

const EMPTY: Draft = { name: "", language: "en", category: "UTILITY", headerText: "", headerExample: "", body: "", bodyExamples: [], footer: "", buttons: [] };

const LANGUAGES = [
  ["en", "English"],
  ["en_US", "English (US)"],
  ["en_GB", "English (UK)"],
  ["hi", "Hindi"],
  ["mr", "Marathi"],
  ["gu", "Gujarati"],
  ["ta", "Tamil"],
  ["te", "Telugu"],
  ["kn", "Kannada"],
  ["bn", "Bengali"],
] as const;

const STATUS: Record<string, { tone: "green" | "amber" | "red" | "muted"; text: string; icon: React.ElementType }> = {
  APPROVED: { tone: "green", text: "Approved", icon: CheckCircle2 },
  PENDING: { tone: "amber", text: "In review", icon: Clock },
  IN_APPEAL: { tone: "amber", text: "In appeal", icon: Clock },
  REJECTED: { tone: "red", text: "Rejected", icon: XCircle },
  PAUSED: { tone: "amber", text: "Paused", icon: Clock },
  DISABLED: { tone: "red", text: "Disabled", icon: XCircle },
};
const statusOf = (s: string) => STATUS[s] ?? { tone: "muted" as const, text: s.toLowerCase(), icon: Clock };

const VAR_RE = /\{\{\s*(\d+)\s*\}\}/g;
const bodyVarCount = (body: string) => Math.max(0, ...[...body.matchAll(VAR_RE)].map((m) => Number(m[1])));
const errMessage = (e: unknown) => (e as Error).message;

/** Template text with {{variables}} highlighted. */
function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\{\{\s*[A-Za-z0-9_]+\s*\}\})/g);
  return <>{parts.map((p, i) => (/^\{\{/.test(p) ? <span key={i} className="rounded bg-primary/10 px-0.5 font-semibold text-primary">{p}</span> : <span key={i}>{p}</span>))}</>;
}

/** WhatsApp-style preview of a template. */
function Bubble({ header, body, footer, buttons }: { header?: string | null; body?: string | null; footer?: string | null; buttons: Array<{ type: string; text: string | null }> }) {
  return (
    <div className="max-w-[320px] rounded-lg bg-[#e7fddc] p-2 text-[12.5px] leading-snug text-[#111b21] shadow-sm dark:bg-[#005c4b] dark:text-[#e9edef]">
      {header && <p className="mb-1 font-semibold"><Highlighted text={header} /></p>}
      <p className="whitespace-pre-wrap">{body ? <Highlighted text={body} /> : <span className="opacity-50">Your message…</span>}</p>
      {footer && <p className="mt-1 text-[11px] opacity-60">{footer}</p>}
      {buttons.length > 0 && (
        <div className="-mx-2 -mb-2 mt-2 divide-y divide-black/10 border-t border-black/10 dark:divide-white/10 dark:border-white/10">
          {buttons.map((b, i) => (
            <p key={i} className="flex items-center justify-center gap-1 py-1.5 text-[12px] font-medium text-[#027eb5] dark:text-[#53bdeb]">
              {b.type === "URL" ? <ExternalLink className="size-3" /> : b.type === "PHONE_NUMBER" ? <Phone className="size-3" /> : <Reply className="size-3" />} {b.text || "Button"}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Super Admin → Integrations → WhatsApp → Message templates: every template
 * on the ChatNexGen number's WhatsApp Business Account with its Meta review
 * status, a form to create one and submit it for approval, and a one-click
 * ChatNexGen welcome template.
 */
export function PlatformTemplates({ connected, onWelcomeChange }: { connected: boolean; onWelcomeChange: () => Promise<void> | void }) {
  const [items, setItems] = useState<LibraryTemplate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [creatingWelcome, setCreatingWelcome] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<LibraryTemplate | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems((await api<LibraryTemplate[]>("/api/super-admin/integrations/whatsapp/message-templates")).data);
    } catch (e) {
      setError(errMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (connected) void load();
  }, [connected, load]);

  const welcome = items?.find((t) => t.name === WELCOME_NAME) ?? null;

  const createWelcome = async () => {
    setCreatingWelcome(true);
    try {
      const res = (await api<{ status: string; created: boolean }>("/api/super-admin/integrations/whatsapp/message-templates/welcome", { method: "POST", json: {} })).data;
      toast.success(
        res.status === "APPROVED"
          ? "Welcome template is approved and switched on for new tenants."
          : res.created
            ? "Welcome template sent to Meta. It goes out to new tenants as soon as Meta approves it."
            : "Welcome template linked. It goes out to new tenants as soon as Meta approves it.",
      );
      await Promise.all([load(), onWelcomeChange()]);
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setCreatingWelcome(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api(`/api/super-admin/integrations/whatsapp/message-templates?name=${encodeURIComponent(toDelete.name)}`, { method: "DELETE" });
      toast.success(`${toDelete.name} deleted.`);
      await load();
    } catch (e) {
      toast.error(errMessage(e));
      throw e;
    }
  };

  return (
    <section className={cn("rounded-2xl border border-border/70 bg-card p-4", !connected && "opacity-60")} aria-labelledby="platform-templates-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="platform-templates-title" className="flex items-center gap-1.5 text-sm font-semibold"><FileText className="size-3.5 text-primary" /> Message templates</h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Templates on the ChatNexGen WhatsApp number. Create one here and it is sent to Meta for approval; approval usually takes minutes, sometimes up to 24 hours.</p>
        </div>
        {connected && (
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} /> Refresh status
            </Button>
            <Button size="sm" className="h-8 gap-1.5" onClick={() => setShowForm((v) => !v)}>
              {showForm ? <X className="size-3.5" /> : <Plus className="size-3.5" />} {showForm ? "Close" : "New template"}
            </Button>
          </div>
        )}
      </div>

      {!connected ? (
        <p className="mt-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-[12px] text-muted-foreground">Connect the WhatsApp number above first.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {/* The ChatNexGen welcome template */}
          {items && (
            <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5", welcome?.status === "APPROVED" ? "border-emerald-500/30 bg-emerald-500/5" : "border-primary/30 bg-primary/5")}>
              <Sparkles className="size-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold">ChatNexGen welcome template</p>
                <p className="text-[12px] text-muted-foreground">
                  {!welcome
                    ? 'Sent to a new tenant owner after onboarding: "Hi {first name}, welcome to ChatNexGen! Your workspace for {business} is ready…" with an Open dashboard button.'
                    : welcome.status === "APPROVED"
                      ? welcome.usedForWelcome ? "Approved and used for the welcome message." : "Approved. Use it for the welcome message below."
                      : welcome.status === "REJECTED"
                        ? `Meta rejected it${welcome.rejectedReason ? ` (${welcome.rejectedReason})` : ""}. Delete it and create it again after changing the text, or create your own below.`
                        : "Waiting for Meta's review. It is sent to new tenants automatically once approved."}
                </p>
              </div>
              {welcome ? (
                <>
                  <StatusPill status={welcome.status} />
                  {welcome.status !== "REJECTED" && !welcome.usedForWelcome && (
                    <Button size="sm" variant="outline" className="h-8 gap-1.5" disabled={creatingWelcome} onClick={() => void createWelcome()}>
                      {creatingWelcome ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Use for welcome
                    </Button>
                  )}
                </>
              ) : (
                <Button size="sm" className="h-8 gap-1.5" disabled={creatingWelcome} onClick={() => void createWelcome()}>
                  {creatingWelcome ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Create &amp; send to Meta
                </Button>
              )}
            </div>
          )}

          {showForm && (
            <TemplateForm
              onCreated={async () => {
                setShowForm(false);
                await load();
              }}
            />
          )}

          {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>}

          {loading && !items ? (
            <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted/60" />)}</div>
          ) : items && !items.length ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted-foreground">No templates on this WhatsApp account yet.</p>
          ) : items ? (
            <ul className="divide-y divide-border/70 rounded-xl border border-border/70">
              {items.map((t) => (
                <li key={`${t.name}|${t.language}`} className="grid gap-3 px-3 py-2.5 md:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-mono text-[12.5px] font-semibold">{t.name}</p>
                      <Pill>{t.language}</Pill>
                      <Pill tone="blue">{t.category.toLowerCase()}</Pill>
                      <StatusPill status={t.status} />
                      {t.usedForWelcome && <Pill tone="green">Welcome message</Pill>}
                    </div>
                    {t.body && <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[12px] text-muted-foreground"><Highlighted text={t.body} /></p>}
                    {t.status === "REJECTED" && t.rejectedReason && <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">Reason: {t.rejectedReason}</p>}
                  </div>
                  <div className="flex items-start justify-end gap-1">
                    <Button size="sm" variant="ghost" className="h-7 gap-1 text-[11px] text-muted-foreground hover:text-destructive" disabled={t.usedForWelcome} title={t.usedForWelcome ? "Used for the welcome message" : "Delete from Meta"} onClick={() => setToDelete(t)}>
                      <Trash2 className="size-3.5" /> Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(toDelete)}
        onOpenChange={(open: boolean) => !open && setToDelete(null)}
        title={`Delete ${toDelete?.name ?? "this template"}?`}
        description="It is deleted from the WhatsApp Business Account on Meta, in every language."
        notes={["Meta does not let you reuse the same name for 30 days after deleting it."]}
        confirmText="Delete"
        variant="destructive"
        icon="delete"
        onConfirm={remove}
      />
    </section>
  );
}

function StatusPill({ status }: { status: string }) {
  const s = statusOf(status);
  const Icon = s.icon;
  return (
    <Pill tone={s.tone}>
      <span className="inline-flex items-center gap-1"><Icon className="size-3" /> {s.text}</span>
    </Pill>
  );
}

function TemplateForm({ onCreated }: { onCreated: () => Promise<void> | void }) {
  const [d, setD] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const varCount = useMemo(() => bodyVarCount(d.body), [d.body]);
  const headerHasVar = /\{\{\s*1\s*\}\}/.test(d.headerText);

  const addVariable = () => set("body", `${d.body}${d.body && !/\s$/.test(d.body) ? " " : ""}{{${varCount + 1}}}`);
  const setButton = (i: number, b: DraftButton) => set("buttons", d.buttons.map((x, j) => (j === i ? b : x)));
  const addButton = (type: DraftButton["type"]) =>
    set("buttons", [...d.buttons, type === "URL" ? { type, text: "", url: "https://", example: "" } : type === "PHONE_NUMBER" ? { type, text: "Call us", phone: "+91" } : { type, text: "" }]);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/super-admin/integrations/whatsapp/message-templates", {
        method: "POST",
        json: { ...d, name: d.name.trim().toLowerCase(), bodyExamples: Array.from({ length: varCount }, (_, i) => d.bodyExamples[i] ?? "") },
      });
      toast.success(`${d.name} sent to Meta for approval.`);
      setD(EMPTY);
      await onCreated();
    } catch (e) {
      setErr(errMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 rounded-xl border border-border/70 bg-muted/20 p-3 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Template name" hint="Lowercase, digits and _ only.">
            <Input value={d.name} onChange={(e) => set("name", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))} placeholder="chatnexgen_update" maxLength={512} className={cn(inputCls, "font-mono")} />
          </Field>
          <Field label="Language">
            <select value={d.language} onChange={(e) => set("language", e.target.value)} className={selectCls}>
              {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label} ({code})</option>)}
            </select>
          </Field>
          <Field label="Category" hint={d.category === "UTILITY" ? "Account and service updates." : "Offers and promotions."}>
            <select value={d.category} onChange={(e) => set("category", e.target.value as Draft["category"])} className={selectCls}>
              <option value="UTILITY">Utility</option>
              <option value="MARKETING">Marketing</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Header (optional)" hint="Up to 60 characters. One variable {{1}} allowed.">
            <Input value={d.headerText} onChange={(e) => set("headerText", e.target.value)} maxLength={60} className={inputCls} placeholder="Welcome to ChatNexGen" />
          </Field>
          {headerHasVar && (
            <Field label="Header sample for {{1}}">
              <Input value={d.headerExample} onChange={(e) => set("headerExample", e.target.value)} maxLength={60} className={inputCls} />
            </Field>
          )}
        </div>

        <Field label={<span className="flex items-center justify-between">Message <span className="text-[11px] font-normal text-muted-foreground">{d.body.length}/1024</span></span>}>
          <Textarea value={d.body} onChange={(e) => set("body", e.target.value)} maxLength={1024} rows={6} className="text-[13px]" placeholder={"Hi {{1}}, thanks for joining ChatNexGen…"} />
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={addVariable}><Plus className="size-3" /> Add variable {`{{${varCount + 1}}}`}</Button>
          <span className="text-[11px] text-muted-foreground">Variables can&apos;t be at the very start or end of the message.</span>
        </div>
        {varCount > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: varCount }, (_, i) => (
              <Field key={i} label={`Sample for {{${i + 1}}}`} hint={i === 0 ? "Meta reviews the template with these values." : undefined}>
                <Input value={d.bodyExamples[i] ?? ""} onChange={(e) => set("bodyExamples", Array.from({ length: varCount }, (_, j) => (j === i ? e.target.value : d.bodyExamples[j] ?? "")))} maxLength={200} className={inputCls} placeholder={i === 0 ? "Asha" : "Sunrise Clinic"} />
              </Field>
            ))}
          </div>
        )}

        <Field label="Footer (optional)" hint="Up to 60 characters, no variables.">
          <Input value={d.footer} onChange={(e) => set("footer", e.target.value)} maxLength={60} className={inputCls} placeholder="ChatNexGen by SAP DigiTech Solutions" />
        </Field>

        <div className="space-y-2">
          <p className="text-[12px] font-medium">Buttons (optional, up to 3)</p>
          {d.buttons.map((b, i) => (
            <div key={i} className="flex flex-wrap items-start gap-2 rounded-lg border border-border/70 bg-card p-2">
              <Pill tone="blue">{b.type === "URL" ? "Link" : b.type === "PHONE_NUMBER" ? "Call" : "Quick reply"}</Pill>
              <Input value={b.text} onChange={(e) => setButton(i, { ...b, text: e.target.value })} maxLength={25} placeholder="Button label" aria-label="Button label" className={cn(inputCls, "w-36")} />
              {b.type === "URL" && (
                <>
                  <Input value={b.url} onChange={(e) => setButton(i, { ...b, url: e.target.value })} maxLength={2000} placeholder="https://chatnexgen.online/dashboard" aria-label="Button link" className={cn(inputCls, "min-w-[200px] flex-1")} />
                  {/\{\{\s*1\s*\}\}$/.test(b.url) && <Input value={b.example} onChange={(e) => setButton(i, { ...b, example: e.target.value })} placeholder="Full sample link" aria-label="Sample link" className={cn(inputCls, "min-w-[180px] flex-1")} />}
                </>
              )}
              {b.type === "PHONE_NUMBER" && <Input value={b.phone} onChange={(e) => setButton(i, { ...b, phone: e.target.value })} placeholder="+917745868073" aria-label="Phone number" className={cn(inputCls, "w-40")} />}
              <button type="button" onClick={() => set("buttons", d.buttons.filter((_, j) => j !== i))} className="ml-auto rounded p-1 text-muted-foreground hover:text-destructive" aria-label="Remove button"><X className="size-3.5" /></button>
            </div>
          ))}
          {d.buttons.length < 3 && (
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={() => addButton("URL")}><ExternalLink className="size-3" /> Link</Button>
              <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={() => addButton("QUICK_REPLY")}><Reply className="size-3" /> Quick reply</Button>
              {!d.buttons.some((b) => b.type === "PHONE_NUMBER") && <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={() => addButton("PHONE_NUMBER")}><Phone className="size-3" /> Call</Button>}
            </div>
          )}
        </div>

        {err && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{err}</p>}
        <div className="flex items-center gap-2">
          <Button size="sm" className="gap-1.5" disabled={busy || !d.name || !d.body.trim()} onClick={() => void submit()}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Submit to Meta for approval
          </Button>
          <span className="text-[11px] text-muted-foreground">Meta reviews every template before it can be sent.</span>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Preview</p>
        <div className="rounded-xl bg-[#efeae2] p-3 dark:bg-[#0b141a]">
          <Bubble header={d.headerText} body={d.body} footer={d.footer} buttons={d.buttons} />
        </div>
      </div>
    </div>
  );
}
