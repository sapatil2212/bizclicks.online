"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Info, Loader2, Plus, Save, Send, Smartphone, Trash2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LoadState, PageHeader, Panel, inputCls, rApi, useRestaurantData } from "@/components/restaurant/shared";
import type { Settings } from "@/components/restaurant/types";
import { NOTIFICATION_EVENT_META, NOTIFICATION_EVENTS, type NotificationEvent, type NotificationTemplate } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

interface LogRow { id: string; event: string; audience: string; recipient: string; status: string; error: string | null; message: string; createdAt: string }

export default function RestaurantNotificationsPage() {
  const { data, error, loading, reload } = useRestaurantData<Settings>("/settings", { kinds: ["settings"], pollMs: 600_000 });
  const log = useRestaurantData<LogRow[]>("/notifications/log", { kinds: ["order", "request"], pollMs: 60_000 });
  const [customer, setCustomer] = useState(true);
  const [staff, setStaff] = useState(false);
  const [numbers, setNumbers] = useState<string[]>([]);
  const [templates, setTemplates] = useState<Record<NotificationEvent, NotificationTemplate> | null>(null);
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [testing, setTesting] = useState<NotificationEvent | null>(null);

  useEffect(() => {
    if (!data) return;
    setCustomer(data.notifyCustomerWhatsapp);
    setStaff(data.notifyStaffWhatsapp);
    setNumbers(data.staffNotifyNumbers.length ? data.staffNotifyNumbers : [""]);
    setTemplates(data.notificationTemplates);
  }, [data]);

  const save = async () => {
    if (!templates) return;
    setSaving(true);
    try {
      await rApi("/settings/notifications", { method: "PUT", json: { notifyCustomerWhatsapp: customer, notifyStaffWhatsapp: staff, staffNotifyNumbers: numbers.filter((n) => n.trim()), notificationTemplates: templates } });
      toast.success("Notification settings saved");
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const test = async (event: NotificationEvent) => {
    if (!testTo.trim()) return toast.error("Enter a WhatsApp number to send the test to.");
    setTesting(event);
    try {
      const r = await rApi<{ sent: boolean }>("/notifications/test", { method: "POST", json: { event, to: testTo } });
      if (r.sent) toast.success("Test message sent");
      else toast.error("Not delivered. That number must message your WhatsApp number first (24-hour rule), and WhatsApp must be connected.");
      void log.reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setTesting(null);
    }
  };

  const setTpl = (event: NotificationEvent, patch: Partial<NotificationTemplate>) => setTemplates((t) => (t ? { ...t, [event]: { ...t[event], ...patch } } : t));

  const group = (audience: "customer" | "staff") => NOTIFICATION_EVENTS.filter((e) => NOTIFICATION_EVENT_META[e].audience === audience);

  return (
    <div className="space-y-5">
      <PageHeader
        title="WhatsApp Notifications"
        subtitle="Order updates to guests and alerts to your staff, sent from your connected WhatsApp number."
        actions={<Button size="sm" onClick={save} disabled={saving || !templates} className="gap-1.5">{saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save</Button>}
      />
      <div className="flex gap-2 rounded-xl border border-sky-500/30 bg-sky-500/5 px-4 py-3 text-xs">
        <Info className="mt-0.5 size-4 shrink-0 text-sky-600" />
        <p>
          WhatsApp delivers these free-form messages only to numbers that messaged you in the last 24 hours. Guests get a “Get updates on WhatsApp” button on their order page, which opens that window. Make sure WhatsApp is connected in <Link href="/connections" className="font-medium text-primary hover:underline">Integrations</Link>. Placeholders: {"{{name}} {{restaurant}} {{order}} {{table}} {{total}} {{items}} {{link}} {{request}} {{reason}}"}.
        </p>
      </div>
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        {templates && (
          <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
            <div className="space-y-5">
              <Panel title="Guest updates" action={<label className="flex items-center gap-2 text-xs">Send to guests <Switch checked={customer} onCheckedChange={setCustomer} /></label>}>
                <div className={cn("space-y-4", !customer && "opacity-50")}>
                  {group("customer").map((e) => (
                    <TemplateRow key={e} event={e} tpl={templates[e]} onChange={(p) => setTpl(e, p)} onTest={() => test(e)} testing={testing === e} />
                  ))}
                </div>
              </Panel>
              <Panel title="Staff alerts" action={<label className="flex items-center gap-2 text-xs">Send to staff <Switch checked={staff} onCheckedChange={setStaff} /></label>}>
                <div className={cn("space-y-4", !staff && "opacity-50")}>
                  <div>
                    <p className="mb-1.5 text-xs font-medium">Staff WhatsApp numbers</p>
                    <div className="space-y-2">
                      {numbers.map((n, i) => (
                        <div key={i} className="flex gap-2">
                          <Input className={inputCls} value={n} onChange={(ev) => setNumbers(numbers.map((x, j) => (j === i ? ev.target.value : x)))} placeholder="e.g. 98765 43210" inputMode="tel" maxLength={20} />
                          <Button size="icon-sm" variant="ghost" onClick={() => setNumbers(numbers.filter((_, j) => j !== i))} aria-label="Remove number"><Trash2 className="size-3.5" /></Button>
                        </div>
                      ))}
                      {numbers.length < 10 && <Button size="sm" variant="outline" onClick={() => setNumbers([...numbers, ""])} className="gap-1.5"><Plus className="size-3.5" /> Add number</Button>}
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">The dashboard bell and sound alert everyone signed in, whatever is set here.</p>
                  </div>
                  {group("staff").map((e) => (
                    <TemplateRow key={e} event={e} tpl={templates[e]} onChange={(p) => setTpl(e, p)} onTest={() => test(e)} testing={testing === e} />
                  ))}
                </div>
              </Panel>
            </div>
            <div className="space-y-5">
              <Panel title="Send a test">
                <Input className={inputCls} value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Your WhatsApp number" inputMode="tel" maxLength={20} />
                <p className="mt-1.5 text-[11px] text-muted-foreground">Then press “Test” next to a message. Save first to test your edits.</p>
              </Panel>
              <Panel title="Recent messages">
                <LoadState loading={log.loading && !log.data} error={log.data ? null : log.error} onRetry={log.reload}>
                  {!log.data?.length ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">No messages sent yet.</p>
                  ) : (
                    <ul className="max-h-[32rem] space-y-2.5 overflow-y-auto">
                      {log.data.map((l) => (
                        <li key={l.id} className="rounded-lg border border-border/60 p-2.5 text-xs">
                          <div className="flex items-center gap-1.5">
                            {l.status === "sent" ? <CheckCircle2 className="size-3.5 text-emerald-600" /> : <XCircle className="size-3.5 text-red-600" />}
                            <span className="font-medium">{NOTIFICATION_EVENT_META[l.event as NotificationEvent]?.label ?? l.event}</span>
                            <span className="ml-auto text-muted-foreground">{new Date(l.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                          </div>
                          <p className="mt-1 text-muted-foreground">To +{l.recipient}</p>
                          <p className="mt-1 line-clamp-3">{l.message}</p>
                          {l.error && <p className="mt-1 text-red-600 dark:text-red-400">{l.error}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </LoadState>
              </Panel>
            </div>
          </div>
        )}
      </LoadState>
    </div>
  );
}

function TemplateRow({ event, tpl, onChange, onTest, testing }: { event: NotificationEvent; tpl: NotificationTemplate; onChange: (p: Partial<NotificationTemplate>) => void; onTest: () => void; testing: boolean }) {
  const meta = NOTIFICATION_EVENT_META[event];
  return (
    <div className="rounded-xl border border-border/70 p-3">
      <div className="flex items-center gap-2">
        <Smartphone className="size-3.5 text-primary" />
        <p className="text-sm font-medium">{meta.label}</p>
        <span className="hidden text-[11px] text-muted-foreground sm:inline">{meta.hint}</span>
        <span className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs" onClick={onTest} disabled={testing}>{testing ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />} Test</Button>
          <Switch checked={tpl.enabled} onCheckedChange={(v) => onChange({ enabled: v })} aria-label={`${meta.label} on`} />
        </span>
      </div>
      <Textarea className="mt-2 min-h-16 text-[13px]" value={tpl.text} onChange={(e) => onChange({ text: e.target.value })} maxLength={1000} disabled={!tpl.enabled} />
    </div>
  );
}
