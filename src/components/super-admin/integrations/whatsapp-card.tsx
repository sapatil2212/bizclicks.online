"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, Eye, EyeOff, Loader2, MessageCircle, RefreshCw, Save, Send, ShieldCheck, Trash2, Webhook, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { api } from "@/lib/campaigns/api";
import { cn } from "@/lib/utils";
import { Field, fmtDateTime, inputCls, Pill, selectCls, useAdminApi } from "@/components/super-admin/offers/shared";
import { PlatformTemplates } from "./platform-templates";

type Trigger = "registered" | "activated";
type Source = "first_name" | "full_name" | "business_name" | "email" | "phone" | "plan" | "dashboard_url" | "login_url" | "site_url" | "static";
interface Slot { key: string; part: "header" | "body" | "button"; name: string; buttonIndex?: number }
type Mapping = Record<string, { source: Source; text?: string }>;

interface Status {
  connection: { phoneNumberId: string; wabaId: string; displayPhone: string | null; verifiedName: string | null; qualityRating: string | null; connectedAt: string; updatedBy: string; hasAppSecret: boolean; verifyToken: string | null } | null;
  health: { ok: boolean; message: string } | null;
  webhookUrl: string;
  welcome: { enabled: boolean; trigger: Trigger; templateName: string | null; language: string | null; slots: Slot[]; mapping: Mapping; defaultCountryCode: string; awaitingApproval?: boolean; updatedAt: string | null; updatedBy: string | null };
  sources: Record<Source, string>;
  encryptionReady: boolean;
  recent: Array<{ at: string; kind: "welcome" | "test"; trigger?: Trigger; to: string; email?: string; ok: boolean; error?: string }>;
}

interface Template {
  name: string;
  language: string;
  category: string;
  header: string | null;
  body: string | null;
  footer: string | null;
  buttons: Array<{ type: string; url: string | null }>;
  slots: Slot[];
  unsupported: string | null;
}

const MASKED = "••••••••••••••••";
const MASKED_SECRET = "••••••••••••••••••••••••••••••••";
const Req = () => <span className="text-destructive"> *</span>;

async function copy(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  } catch {
    toast.error("Could not copy. Select the text and copy it manually.");
  }
}

function CopyButton({ value, label }: { value: string; label: string }) {
  return (
    <Button type="button" variant="outline" size="icon-sm" className="size-8 shrink-0" aria-label={`Copy ${label}`} title={`Copy ${label}`} disabled={!value} onClick={() => void copy(value, label)}>
      <Copy className="size-3.5" />
    </Button>
  );
}
const errMessage = (e: unknown) => (e as Error).message;
const errField = (e: unknown) => {
  const d = (e as { details?: { field?: string; issues?: Array<{ path?: string }> } }).details;
  return d?.field ?? d?.issues?.[0]?.path;
};

const SETUP_STEPS: React.ReactNode[] = [
  <>In <a href="https://business.facebook.com" target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">Meta Business Suite</a>, use the ChatNexGen business and its WhatsApp Business Account.</>,
  <>On <span className="text-primary">developers.facebook.com</span> open the app, then <b>WhatsApp → API Setup</b>. Copy the <b>Phone Number ID</b> and the <b>WhatsApp Business Account ID</b>.</>,
  <>Under <b>Business Settings → System Users</b> create a <b>permanent token</b> with <code className="font-mono">whatsapp_business_messaging</code> and <code className="font-mono">whatsapp_business_management</code>.</>,
  <>Optional but recommended: copy the <b>App secret</b> from <b>App settings → Basic</b>, so webhooks for this number are signature-checked.</>,
  <>Paste the values here and click <b>Save and connect</b>. The token is checked with Meta; the token and secret are stored encrypted.</>,
  <>In <b>WhatsApp → Configuration → Webhook</b>, paste the <b>Callback URL</b> and <b>Verify token</b> from this page, then subscribe to <b>messages</b>.</>,
  <>Under <b>Message templates</b> below, click <b>Create &amp; send to Meta</b> for the ChatNexGen welcome template (or create your own). Meta reviews it, usually within minutes.</>,
  <>The welcome template is linked to the welcome message straight away and goes out to new tenants once Meta approves it. Send a test to your own number after approval.</>,
];

/** Template text with {{variables}} highlighted. */
function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\{\{\s*[A-Za-z0-9_]+\s*\}\})/g);
  return <>{parts.map((p, i) => (/^\{\{/.test(p) ? <span key={i} className="rounded bg-primary/10 px-0.5 font-semibold text-primary">{p}</span> : <span key={i}>{p}</span>))}</>;
}

const slotLabel = (s: Slot) => (s.part === "header" ? `Header {{${s.name}}}` : s.part === "button" ? `Button ${(s.buttonIndex ?? 0) + 1} link {{${s.name}}}` : `{{${s.name}}}`);
const defaultSource = (s: Slot, i: number): Source => (s.part === "button" ? "static" : i === 0 ? "first_name" : "business_name");

export function WhatsappIntegration() {
  const { data, error, loading, reload } = useAdminApi<Status>("/api/super-admin/integrations/whatsapp");
  if (loading && !data) return <div className="h-64 animate-pulse rounded-2xl bg-muted/60" />;
  if (error && !data) return <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>;
  if (!data) return null;
  return (
    <div className="space-y-4">
      <ConnectionSection key={`c-${data.connection?.connectedAt ?? "none"}`} status={data} onChange={reload} />
      <PlatformTemplates connected={Boolean(data.connection)} onWelcomeChange={reload} />
      <WelcomeSection key={`w-${data.welcome.updatedAt ?? "none"}-${data.connection?.wabaId ?? ""}`} status={data} onChange={reload} />
      <RecentSends status={data} />
    </div>
  );
}

// ── connection ───────────────────────────────────────────────────────

function ConnectionSection({ status, onChange }: { status: Status; onChange: () => Promise<void> | void }) {
  const c = status.connection;
  const [phoneNumberId, setPhoneNumberId] = useState(c?.phoneNumberId ?? "");
  const [wabaId, setWabaId] = useState(c?.wabaId ?? "");
  const [token, setToken] = useState(c ? MASKED : "");
  const [showToken, setShowToken] = useState(false);
  const [appSecret, setAppSecret] = useState(c?.hasAppSecret ? MASKED_SECRET : "");
  const [verifyToken, setVerifyToken] = useState(c?.verifyToken ?? "");
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);
  const [fieldError, setFieldError] = useState<{ field?: string; message: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const connected = Boolean(c && status.health?.ok);
  const secretTyped = appSecret !== MASKED_SECRET && appSecret.trim() !== "";
  const changed =
    phoneNumberId.trim() !== (c?.phoneNumberId ?? "") ||
    wabaId.trim() !== (c?.wabaId ?? "") ||
    (token !== MASKED && token.trim() !== "") ||
    secretTyped ||
    (verifyToken.trim() !== "" && verifyToken.trim() !== (c?.verifyToken ?? ""));
  const webhookUrl = status.webhookUrl || (typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook` : "");
  const errFor = (f: string) => (fieldError?.field === f ? fieldError.message : null);

  const save = async () => {
    setBusy("save");
    setFieldError(null);
    try {
      const res = await api<Status>("/api/super-admin/integrations/whatsapp", { method: "PUT", json: { phoneNumberId: phoneNumberId.trim(), wabaId: wabaId.trim(), accessToken: token === MASKED ? "" : token.trim(), appSecret: secretTyped ? appSecret.trim() : "", verifyToken: verifyToken.trim() } });
      toast.success(res.data.connection?.verifiedName ? `Connected to ${res.data.connection.verifiedName}` : "WhatsApp number connected.");
      await onChange();
    } catch (e) {
      setFieldError({ field: errField(e), message: errMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy("remove");
    try {
      await api("/api/super-admin/integrations/whatsapp", { method: "DELETE" });
      toast.success("WhatsApp number disconnected.");
      setConfirmRemove(false);
      await onChange();
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className={cn("rounded-2xl border p-4", connected ? "border-emerald-500/30 bg-emerald-500/5" : c ? "border-amber-500/40 bg-amber-500/5" : "border-border/70 bg-card")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {connected ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600 dark:text-emerald-400" /> : c ? <AlertTriangle className="mt-0.5 size-4 text-amber-600 dark:text-amber-400" /> : <XCircle className="mt-0.5 size-4 text-muted-foreground" />}
            <div>
              <p className="text-sm font-semibold">
                {connected ? `ChatNexGen WhatsApp connected${c?.verifiedName ? ` · ${c.verifiedName}` : ""}` : c ? "ChatNexGen WhatsApp needs attention" : "ChatNexGen WhatsApp not connected"}
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {connected
                  ? [c?.displayPhone, status.welcome.enabled ? `Welcome message on (${status.welcome.trigger === "registered" ? "on registration" : "on first activation"})` : "Welcome message off"].filter(Boolean).join(" · ")
                  : c
                    ? status.health?.message
                    : "Connect the official ChatNexGen number to send a welcome message to every new tenant."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {connected && c?.qualityRating && <Pill tone={c.qualityRating === "GREEN" ? "green" : c.qualityRating === "YELLOW" ? "amber" : "red"}>Quality {c.qualityRating.toLowerCase()}</Pill>}
            <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => void onChange()}><RefreshCw className="size-3.5" /> Refresh</Button>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-2xl border border-border/70 bg-card p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold"><MessageCircle className="size-3.5 text-primary" /> API credentials</h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">From Meta → WhatsApp → API Setup. The token and secret are encrypted before they are stored.</p>

          {!status.encryptionReady && (
            <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-700 dark:text-amber-400">
              ENCRYPTION_KEY (64 hex characters) is not set on the server, so the token cannot be saved. Set it and restart.
            </p>
          )}

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <Field label={<>Phone Number ID<Req /></>} hint={errFor("phoneNumberId") ? <span className="text-destructive">{errFor("phoneNumberId")}</span> : "e.g. 100234567890123"}>
              <Input value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value.trim())} placeholder="Phone Number ID" className={`${inputCls} font-mono`} inputMode="numeric" autoComplete="off" />
            </Field>
            <Field label={<>WhatsApp Business Account ID<Req /></>} hint={errFor("wabaId") ? <span className="text-destructive">{errFor("wabaId")}</span> : "Needed to list the approved templates."}>
              <Input value={wabaId} onChange={(e) => setWabaId(e.target.value.trim())} placeholder="WABA ID" className={`${inputCls} font-mono`} inputMode="numeric" autoComplete="off" />
            </Field>
            <Field className="md:col-span-2" label={<>Permanent access token{!c && <Req />}</>} hint={errFor("accessToken") ? <span className="text-destructive">{errFor("accessToken")}</span> : c ? "Saved and hidden. Click the field to replace it." : "From Business Settings → System Users."}>
              <div className="relative">
                <Input
                  type={showToken ? "text" : "password"}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  onFocus={() => token === MASKED && setToken("")}
                  onBlur={() => c && !token.trim() && setToken(MASKED)}
                  placeholder="Paste the permanent access token"
                  className={`${inputCls} pr-8 font-mono`}
                  autoComplete="new-password"
                  spellCheck={false}
                />
                <button type="button" onClick={() => setShowToken((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showToken ? "Hide token" : "Show token"}>
                  {showToken ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </Field>
            <Field
              className="md:col-span-2"
              label="Meta app secret (recommended, verifies webhook signatures)"
              hint={errFor("appSecret") ? <span className="text-destructive">{errFor("appSecret")}</span> : c?.hasAppSecret && appSecret === MASKED_SECRET ? "Hidden for security. Re-enter it to update." : "Meta → App settings → Basic → App secret."}
            >
              <Input
                type="password"
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                onFocus={() => appSecret === MASKED_SECRET && setAppSecret("")}
                onBlur={() => c?.hasAppSecret && !appSecret.trim() && setAppSecret(MASKED_SECRET)}
                placeholder="Paste the app secret"
                className={`${inputCls} font-mono`}
                autoComplete="new-password"
                spellCheck={false}
              />
            </Field>
          </div>

          <div className="mt-4 border-t border-border/70 pt-3">
            <h4 className="flex items-center gap-1.5 text-sm font-semibold"><Webhook className="size-3.5 text-primary" /> Webhook</h4>
            <p className="mt-0.5 text-[12px] text-muted-foreground">Paste both values in Meta → WhatsApp → Configuration → Webhook, then subscribe to <b>messages</b>. The verify token must match exactly.</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <Field label="Callback URL">
                <div className="flex gap-1.5">
                  <Input readOnly value={webhookUrl} className={`${inputCls} bg-muted/40 font-mono`} onFocus={(e) => e.currentTarget.select()} />
                  <CopyButton value={webhookUrl} label="Callback URL" />
                </div>
              </Field>
              <Field
                label="Verify token"
                hint={errFor("verifyToken") ? <span className="text-destructive">{errFor("verifyToken")}</span> : c ? "Change it here and in Meta together." : "Any word you choose, or leave blank to have one generated."}
              >
                <div className="flex gap-1.5">
                  <Input value={verifyToken} onChange={(e) => setVerifyToken(e.target.value.trim())} placeholder="e.g. chatnexgen-2026" className={`${inputCls} font-mono`} autoComplete="off" spellCheck={false} />
                  <CopyButton value={verifyToken} label="Verify token" />
                </div>
              </Field>
            </div>
          </div>

          {fieldError && !["phoneNumberId", "wabaId", "accessToken", "appSecret", "verifyToken"].includes(fieldError.field ?? "") && (
            <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{fieldError.message}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
            <Button size="sm" className="h-8 gap-1.5" disabled={busy !== null || !status.encryptionReady || !phoneNumberId || !wabaId || (!c && !token.trim()) || (Boolean(c) && !changed)} onClick={() => void save()}>
              {busy === "save" ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />} {c ? "Save changes" : "Save and connect"}
            </Button>
            {c && (
              <Button size="sm" variant="ghost" className="ml-auto h-8 gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={busy !== null} onClick={() => setConfirmRemove(true)}>
                <Trash2 className="size-3.5" /> Disconnect
              </Button>
            )}
          </div>
          {c && <p className="mt-2 text-[11px] text-muted-foreground">Connected {fmtDateTime(c.connectedAt)} by {c.updatedBy}.</p>}
        </section>

        <aside className="rounded-2xl border border-border/70 bg-card p-4">
          <h3 className="text-sm font-semibold">How to connect</h3>
          <ol className="mt-2 space-y-2">
            {SETUP_STEPS.map((step, i) => (
              <li key={i} className="flex gap-2 text-[12px]">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">{i + 1}</span>
                <span className="text-muted-foreground">{step}</span>
              </li>
            ))}
          </ol>
          <a href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 border-t border-border/70 pt-3 text-[12px] font-medium text-primary hover:underline">
            <ExternalLink className="size-3.5" /> Meta WhatsApp Cloud API docs
          </a>
        </aside>
      </div>

      <ConfirmationDialog
        isOpen={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Disconnect the ChatNexGen WhatsApp number?"
        description="The saved Phone Number ID, WABA ID and token are removed from this dashboard."
        notes={["New tenants stop getting the WhatsApp welcome message until a number is connected again.", "Tenants' own WhatsApp connections are not affected."]}
        confirmText="Disconnect"
        variant="destructive"
        icon="delete"
        onConfirm={remove}
      />
    </>
  );
}

// ── welcome message ──────────────────────────────────────────────────

function WelcomeSection({ status, onChange }: { status: Status; onChange: () => Promise<void> | void }) {
  const w = status.welcome;
  const connected = Boolean(status.connection);
  const [enabled, setEnabled] = useState(w.enabled);
  const [trigger, setTrigger] = useState<Trigger>(w.trigger);
  const [selected, setSelected] = useState(w.templateName && w.language ? `${w.templateName}|${w.language}` : "");
  const [mapping, setMapping] = useState<Mapping>(w.mapping);
  const [countryCode, setCountryCode] = useState(w.defaultCountryCode);
  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testTo, setTestTo] = useState("");
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoadingTemplates(true);
    setTemplatesError(null);
    try {
      setTemplates((await api<Template[]>("/api/super-admin/integrations/whatsapp/templates")).data);
    } catch (e) {
      setTemplatesError(errMessage(e));
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  useEffect(() => {
    if (connected) void loadTemplates();
  }, [connected, loadTemplates]);

  const template = useMemo(() => templates?.find((t) => `${t.name}|${t.language}` === selected) ?? null, [templates, selected]);
  // Before the list loads, fall back to the saved slots so the mapping still shows.
  const slots = template?.slots ?? (selected === `${w.templateName}|${w.language}` ? w.slots : []);

  const pick = (value: string) => {
    setSelected(value);
    setTestResult(null);
    const t = templates?.find((x) => `${x.name}|${x.language}` === value);
    if (t) setMapping((prev) => Object.fromEntries(t.slots.map((s, i) => [s.key, prev[s.key] ?? { source: defaultSource(s, i) }])));
  };

  const savedKey = w.templateName && w.language ? `${w.templateName}|${w.language}` : "";
  const dirty = enabled !== w.enabled || trigger !== w.trigger || selected !== savedKey || countryCode !== w.defaultCountryCode || JSON.stringify(mapping) !== JSON.stringify(w.mapping);

  const save = async () => {
    setBusy("save");
    setSaveError(null);
    const [templateName, language] = selected ? selected.split("|") : [null, null];
    try {
      await api("/api/super-admin/integrations/whatsapp/welcome", { method: "PUT", json: { enabled, trigger, templateName, language, mapping, defaultCountryCode: countryCode } });
      toast.success(enabled ? "Saved. New tenants get the welcome message." : "Saved. The welcome message is off.");
      await onChange();
    } catch (e) {
      setSaveError(errMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const sendTest = async () => {
    setBusy("test");
    setTestResult(null);
    try {
      setTestResult((await api<{ ok: boolean; message: string }>("/api/super-admin/integrations/whatsapp/test", { method: "POST", json: { to: testTo } })).data);
      await onChange();
    } catch (e) {
      setTestResult({ ok: false, message: errMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const sources = Object.entries(status.sources) as Array<[Source, string]>;

  return (
    <section className={cn("rounded-2xl border border-border/70 bg-card p-4", !connected && "opacity-60")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold"><Send className="size-3.5 text-primary" /> Welcome message to new tenants</h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Sent from the ChatNexGen number to the mobile number given at signup. WhatsApp only allows an approved template for the first message.</p>
        </div>
        <label className="flex items-center gap-2 text-[12px] font-medium">
          <Switch checked={enabled} onCheckedChange={(v: boolean) => setEnabled(v)} disabled={!connected} aria-label="Send the welcome message" />
          {enabled ? "On" : "Off"}
        </label>
      </div>

      {!connected ? (
        <p className="mt-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-[12px] text-muted-foreground">Connect the WhatsApp number above first.</p>
      ) : (
        <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-3">
            {w.awaitingApproval && w.templateName && (
              <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span><b className="font-mono">{w.templateName}</b> is waiting for Meta&apos;s approval. It is sent automatically once approved; until then new tenants are skipped (see Recent messages).</span>
              </p>
            )}
            <Field label="Send when">
              <div className="grid gap-2 sm:grid-cols-2">
                {([
                  ["registered", "A tenant registers", "Right after the signup email code is verified."],
                  ["activated", "The account is activated", "After the first payment or your approval."],
                ] as const).map(([value, title, hint]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTrigger(value)}
                    className={cn("rounded-xl border px-3 py-2 text-left transition-colors", trigger === value ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border/70 hover:bg-muted/50")}
                    aria-pressed={trigger === value}
                  >
                    <p className="text-[13px] font-medium">{title}</p>
                    <p className="text-[11px] text-muted-foreground">{hint}</p>
                  </button>
                ))}
              </div>
            </Field>

            <Field
              label="Template"
              hint={templatesError ? <span className="text-destructive">{templatesError}</span> : templates && templates.length === 0 ? "No approved templates on this account yet. Create one in WhatsApp Manager." : "Approved templates on the connected WhatsApp Business Account."}
            >
              <div className="flex gap-1.5">
                <select value={selected} onChange={(e) => pick(e.target.value)} className={selectCls} disabled={loadingTemplates && !templates}>
                  <option value="">{loadingTemplates && !templates ? "Loading templates…" : "Choose a template"}</option>
                  {selected && !template && w.templateName && <option value={selected}>{w.templateName} ({w.language})</option>}
                  {templates?.map((t) => (
                    <option key={`${t.name}|${t.language}`} value={`${t.name}|${t.language}`} disabled={Boolean(t.unsupported)}>
                      {t.name} ({t.language}) · {t.category.toLowerCase()}{t.unsupported ? ` · not supported` : ""}
                    </option>
                  ))}
                </select>
                <Button type="button" size="sm" variant="outline" className="h-8 shrink-0 gap-1.5" onClick={() => void loadTemplates()} disabled={loadingTemplates}>
                  {loadingTemplates ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />} Refresh
                </Button>
              </div>
            </Field>

            {slots.length > 0 && (
              <div className="space-y-2 rounded-xl border border-border/70 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Variables</p>
                {slots.map((s, i) => {
                  const m = mapping[s.key] ?? { source: defaultSource(s, i) };
                  return (
                    <div key={s.key} className="grid items-center gap-2 sm:grid-cols-[140px_180px_minmax(0,1fr)]">
                      <span className="font-mono text-[12px] font-semibold text-primary">{slotLabel(s)}</span>
                      <select value={m.source} onChange={(e) => setMapping((p) => ({ ...p, [s.key]: { source: e.target.value as Source, text: p[s.key]?.text } }))} className={selectCls}>
                        {sources.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      {m.source === "static" ? (
                        <Input value={m.text ?? ""} onChange={(e) => setMapping((p) => ({ ...p, [s.key]: { source: "static", text: e.target.value } }))} placeholder={s.part === "button" ? "Text added to the link, e.g. signup" : "Fixed text"} className={inputCls} />
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{s.part === "button" ? "Added to the end of the button link." : "Filled from the tenant's signup."}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <Field label="Default country code" hint="Added to 10-digit mobile numbers typed without one.">
              <div className="flex w-40 items-center gap-1.5">
                <span className="text-[13px] text-muted-foreground">+</span>
                <Input value={countryCode} onChange={(e) => setCountryCode(e.target.value.replace(/[^\d]/g, "").slice(0, 4))} className={`${inputCls} font-mono`} inputMode="numeric" />
              </div>
            </Field>

            {saveError && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{saveError}</p>}

            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
              <Button size="sm" className="h-8 gap-1.5" disabled={busy !== null || !dirty || (enabled && !selected)} onClick={() => void save()}>
                {busy === "save" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
              </Button>
              {w.updatedAt && <span className="text-[11px] text-muted-foreground">Last saved {fmtDateTime(w.updatedAt)}{w.updatedBy ? ` by ${w.updatedBy}` : ""}.</span>}
            </div>
          </div>

          {/* Preview + test */}
          <aside className="space-y-3">
            <div className="rounded-xl border border-border/70 bg-[#efeae2] p-3 dark:bg-[#0b141a]">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Preview</p>
              {template ? (
                <div className="max-w-[300px] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[12.5px] leading-relaxed text-neutral-900 shadow-sm dark:bg-[#202c33] dark:text-neutral-100">
                  {template.header && <p className="mb-1 font-semibold"><Highlighted text={template.header} /></p>}
                  {template.body && <p className="whitespace-pre-wrap"><Highlighted text={template.body} /></p>}
                  {template.footer && <p className="mt-1 text-[11px] text-neutral-500">{template.footer}</p>}
                  {template.buttons.length > 0 && (
                    <div className="mt-2 divide-y divide-neutral-200 border-t border-neutral-200 text-center text-[12px] font-medium text-sky-600 dark:divide-neutral-700 dark:border-neutral-700">
                      {template.buttons.map((b, i) => <p key={i} className="py-1.5">{b.type === "URL" ? "Open link" : b.type.replace("_", " ").toLowerCase()}</p>)}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[12px] text-muted-foreground">{selected ? "Loading the template…" : "Pick a template to see it here."}</p>
              )}
            </div>

            <div className="rounded-xl border border-border/70 p-3">
              <p className="text-[12px] font-semibold">Send a test</p>
              <p className="text-[11px] text-muted-foreground">Uses the <b>saved</b> template with sample values (Asha Verma, Sunrise Clinic).</p>
              <div className="mt-2 flex gap-1.5">
                <Input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="+91 98765 43210" className={`${inputCls} font-mono`} inputMode="tel" />
                <Button size="sm" variant="outline" className="h-8 shrink-0 gap-1.5" disabled={busy !== null || !testTo.trim() || !w.templateName} onClick={() => void sendTest()}>
                  {busy === "test" ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Send
                </Button>
              </div>
              {!w.templateName && <p className="mt-1.5 text-[11px] text-muted-foreground">Save a template first.</p>}
              {testResult && (
                <p className={cn("mt-2 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px]", testResult.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "border-destructive/30 bg-destructive/10 text-destructive")}>
                  {testResult.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />} {testResult.message}
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

// ── recent sends ─────────────────────────────────────────────────────

function RecentSends({ status }: { status: Status }) {
  if (!status.recent.length) return null;
  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4">
      <h3 className="text-sm font-semibold">Recent messages</h3>
      <p className="mt-0.5 text-[12px] text-muted-foreground">The last {status.recent.length} welcome and test messages from the ChatNexGen number.</p>
      <div className="mt-2 divide-y divide-border/70">
        {status.recent.map((r, i) => (
          <div key={`${r.at}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[12px]">
            <Pill tone={r.ok ? "green" : "red"}>{r.ok ? "Sent" : "Failed"}</Pill>
            <Pill tone={r.kind === "test" ? "blue" : "muted"}>{r.kind === "test" ? "Test" : r.trigger === "activated" ? "On activation" : "On registration"}</Pill>
            <span className="font-mono">{r.to}</span>
            {r.email && <span className="text-muted-foreground">{r.email}</span>}
            <span className="ml-auto text-muted-foreground">{fmtDateTime(r.at)}</span>
            {r.error && <p className="w-full text-[11px] text-destructive">{r.error}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
