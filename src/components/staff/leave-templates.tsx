'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CheckCircle2, ChevronDown, Clock, FileText, Loader2, RefreshCw, Send, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { api } from '@/components/healthcare/api';
import { cn } from '@/lib/utils';

export const LEAVE_EVENT_IDS = ['doctor_leave', 'leave_reinstated'];

interface Template {
  id: string;
  name: string;
  event: string;
  eventLabel: string;
  bodyText: string;
  variables: Array<{ position: number; example: string }>;
  status: string;
  displayStatus: string;
  issues: string[];
  version: number;
  rejectionReason: string | null;
  inUse: boolean;
}
interface Templates {
  whatsapp: { connected: boolean };
  items: Template[];
}

const WHEN: Record<string, { title: string; when: string }> = {
  doctor_leave: { title: 'Doctor on leave', when: 'Sent when a leave cancels a patient’s appointment.' },
  leave_reinstated: { title: 'Appointment reinstated', when: 'Sent when the leave is cancelled and the appointment is back on.' },
};
const STATUS: Record<string, { label: string; cls: string; icon: typeof Clock }> = {
  Approved: { label: 'Approved', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', icon: CheckCircle2 },
  Pending: { label: 'Waiting for Meta', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', icon: Clock },
  Rejected: { label: 'Rejected', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400', icon: XCircle },
  Paused: { label: 'Paused by Meta', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400', icon: XCircle },
  Disabled: { label: 'Disabled by Meta', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400', icon: XCircle },
};
const NOT_SENT = { label: 'Not sent yet', cls: 'bg-muted text-muted-foreground', icon: FileText };
const SUBMITTABLE = ['Draft', 'Rejected', 'Paused', 'Disabled'];

const fill = (t: Template) => t.bodyText.replace(/\{\{(\d+)\}\}/g, (m, n) => t.variables.find((v) => v.position === Number(n))?.example || m);

/**
 * The two ready-made WhatsApp templates leaves use. Nothing to write: the
 * admin presses "Send for approval" once, and Meta's answer shows here.
 */
export function LeaveTemplates({ onReady }: { onReady: (ready: boolean) => void }) {
  const [data, setData] = useState<Templates | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const all = await api<Templates>('/api/whatsapp/utility-templates', { cache: 'no-store' });
      setData(all);
      setError(null);
      onReady(LEAVE_EVENT_IDS.every((e) => all.items.some((t) => t.event === e && t.status === 'Approved')));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [onReady]);

  useEffect(() => {
    // Async fetch; state is set after the network resolves.
    void load();
  }, [load]);

  // Items come newest version first, so the first per event is the one to act on.
  const items = LEAVE_EVENT_IDS.map((e) => data?.items.find((t) => t.event === e)).filter((t): t is Template => Boolean(t));
  const toSend = items.filter((t) => SUBMITTABLE.includes(t.status) && t.issues.length === 0);
  const waiting = items.some((t) => t.status === 'Pending');
  const allApproved = items.length === LEAVE_EVENT_IDS.length && items.every((t) => t.status === 'Approved');

  const submit = async (list: Template[], key: string) => {
    setBusy(key);
    try {
      const res = await api<{ results: Array<{ name: string; ok: boolean; error?: string }>; succeeded: number; failed: number }>('/api/whatsapp/utility-templates/bulk', { method: 'POST', json: { action: 'submit', ids: list.map((t) => t.id) } });
      if (res.succeeded) toast.success('Sent to Meta for approval. It usually takes a few minutes to a few hours.');
      const failed = res.results.find((r) => !r.ok);
      if (failed) toast.error(failed.error ?? 'Meta did not accept the template.', { duration: 10_000 });
      await load();
    } catch (e) {
      toast.error((e as Error).message, { duration: 8000 });
    } finally {
      setBusy(null);
    }
  };

  const sync = async () => {
    setBusy('sync');
    try {
      await api('/api/whatsapp/utility-templates/sync', { method: 'POST', json: {} });
      await load();
      toast.success('Status updated from Meta.');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (error) {
    return <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[12px]">Could not load the WhatsApp templates: {error} <button type="button" className="font-medium text-primary hover:underline" onClick={() => void load()}>Retry</button></p>;
  }
  if (!data) return <div className="h-[104px] animate-pulse rounded-xl bg-muted/50" />;

  return (
    <section className="rounded-xl border border-border/70 bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold">WhatsApp messages for leaves</h2>
          <p className="text-[11px] text-muted-foreground">
            {allApproved ? 'Both templates are approved. Patients are told automatically.' : waiting && !toSend.length ? 'Meta is reviewing them. Check back in a while.' : 'Ready to use. Send them to Meta once so patients can be reached at any time.'}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {waiting && (
            <Button size="sm" variant="outline" className="gap-1.5" disabled={busy !== null} onClick={() => void sync()}>
              <RefreshCw className={cn('size-3.5', busy === 'sync' && 'animate-spin')} /> Check status
            </Button>
          )}
          {toSend.length > 0 && data.whatsapp.connected && (
            <Button size="sm" className="gap-1.5" disabled={busy !== null} onClick={() => void submit(toSend, 'all')}>
              {busy === 'all' ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Send for approval
            </Button>
          )}
          {!data.whatsapp.connected && <Button size="sm" render={<Link href="/connections" />}>Connect WhatsApp</Button>}
        </div>
      </div>
      <ul className="divide-y divide-border/60 border-t border-border/60">
        {items.map((t) => {
          const s = STATUS[t.status] ?? NOT_SENT;
          const isOpen = preview === t.id;
          return (
            <li key={t.id} className="px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <button type="button" onClick={() => setPreview(isOpen ? null : t.id)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium">{WHEN[t.event]?.title ?? t.eventLabel}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{WHEN[t.event]?.when}</span>
                  </span>
                </button>
                <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium', s.cls)}><s.icon className="size-3" /> {s.label}</span>
              </div>
              {t.rejectionReason && t.status !== 'Approved' && <p className="mt-1.5 pl-6 text-[11px] text-rose-600 dark:text-rose-400">Meta: {t.rejectionReason}</p>}
              {isOpen && (
                <div className="mt-2 pl-6">
                  <div className="max-w-sm rounded-xl bg-[#e5ddd5] p-3 dark:bg-[#0b141a]">
                    <p className="whitespace-pre-wrap rounded-lg rounded-tl-none bg-white p-2.5 text-[12px] leading-relaxed text-[#111b21] shadow-sm dark:bg-[#202c33] dark:text-[#e9edef]">{fill(t)}</p>
                  </div>
                  <Link href="/connections/whatsapp-templates" className="mt-1.5 inline-block text-[11px] font-medium text-primary hover:underline">Edit the wording</Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
