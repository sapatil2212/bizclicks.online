'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CalendarOff, CalendarPlus, ChevronDown, Loader2, MessageCircle, Pencil, Phone, Plus, RefreshCw, RotateCcw, Siren } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { api } from '@/components/healthcare/api';
import { cn } from '@/lib/utils';
import { Chip } from './cards';
import { drName, fmtDay, fmtRange, fmtTime, plural, type DoctorCardData, type Leave, type LeaveAppointment, type LeavePreview } from './types';

interface Data {
  today: string;
  leaves: Leave[];
  profileDates: Array<{ date: string; reason: string }>;
}

type View =
  | { kind: 'list' }
  | { kind: 'form'; editing: Leave | null }
  | { kind: 'cancel'; leave: Leave }
  | { kind: 'release'; date: string };

const fieldCls = 'h-8 text-[13px] md:text-[13px]';
const labelCls = 'text-[11px] font-medium text-muted-foreground';

const PHASE: Record<Leave['phase'], { label: string; tone: 'red' | 'amber' | 'grey' | 'green' }> = {
  ongoing: { label: 'On leave now', tone: 'red' },
  upcoming: { label: 'Upcoming', tone: 'amber' },
  ended: { label: 'Ended', tone: 'grey' },
  cancelled: { label: 'Cancelled', tone: 'green' },
};

/** What to show for one patient: where their appointment stands, and whether they know. */
function appointmentState(a: LeaveAppointment): { tone: 'green' | 'red' | 'amber' | 'grey'; label: string; detail: string | null } {
  if (a.outcome === 'reinstated') {
    const told: Record<string, string | null> = { sent: 'told on WhatsApp', pending: 'sending message…', off: 'not messaged', failed: 'message failed', no_template: 'template not approved', no_consent: 'no WhatsApp consent' };
    const bad = ['failed', 'no_template', 'no_consent'].includes(a.restoreNotice);
    return { tone: bad ? 'amber' : 'green', label: `Reinstated · ${told[a.restoreNotice] ?? a.restoreNotice}`, detail: a.restoreError };
  }
  const kept: Record<string, string> = {
    rebooked: 'Already rebooked',
    slot_taken: 'Slot taken, rebook by hand',
    blocked: 'Clinic or doctor still off that day',
    past: 'Time had passed',
    changed: 'Changed by someone else',
  };
  if (kept[a.outcome]) return { tone: a.outcome === 'slot_taken' ? 'amber' : 'grey', label: kept[a.outcome], detail: null };
  const told: Record<string, { tone: 'green' | 'amber' | 'grey'; label: string }> = {
    sent: { tone: 'green', label: 'Cancelled · told on WhatsApp' },
    pending: { tone: 'grey', label: 'Cancelled · sending message…' },
    off: { tone: 'grey', label: 'Cancelled · not messaged' },
    failed: { tone: 'amber', label: 'Cancelled · message failed, please call' },
    no_template: { tone: 'amber', label: 'Cancelled · template not approved, please call' },
    no_consent: { tone: 'amber', label: 'Cancelled · no WhatsApp consent, please call' },
  };
  const t = told[a.leaveNotice] ?? told.off;
  return { ...t, detail: a.leaveError };
}

/** A doctor's leaves: add an emergency leave, change it, or cancel it and reinstate. */
export function LeaveDialog({ doctor, templatesReady, onClose, onChanged }: { doctor: DoctorCardData; templatesReady: boolean; onClose: () => void; onChanged: () => void }) {
  const name = drName(doctor.name);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<Data>(`/api/healthcare/doctors/${doctor.id}/leaves`, { cache: 'no-store' }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [doctor.id]);

  useEffect(() => {
    // Async fetch; state is set after the network resolves.
    void load();
  }, [load]);

  // Messages go out in the background: follow them until they are all done.
  const pending = data?.leaves.some((l) => l.counts.pending > 0) ?? false;
  useEffect(() => {
    if (!pending) return;
    const t = window.setInterval(() => void load(), 2500);
    return () => window.clearInterval(t);
  }, [pending, load]);

  const done = async (leave: Leave, message: string) => {
    toast.success(message);
    setView({ kind: 'list' });
    setOpen(leave.id);
    onChanged();
    await load();
  };

  const resend = async (leave: Leave) => {
    setBusy(true);
    try {
      const res = await api<Leave & { queued: number }>(`/api/healthcare/leaves/${leave.id}/resend`, { method: 'POST', json: {} });
      toast.success(res.queued ? `Sending ${plural(res.queued, 'message')} again.` : 'Nothing left to resend.');
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const live = (data?.leaves ?? []).filter((l) => l.phase === 'ongoing' || l.phase === 'upcoming');
  const past = (data?.leaves ?? []).filter((l) => l.phase === 'ended' || l.phase === 'cancelled');

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle>{view.kind === 'form' ? (view.editing ? 'Change leave' : 'Add emergency leave') : view.kind === 'list' ? 'Leaves' : 'Cancel leave'}</DialogTitle>
          <DialogDescription className="text-xs">{name}{doctor.specialization ? ` · ${doctor.specialization}` : ''}</DialogDescription>
        </DialogHeader>

        {view.kind === 'form' && data && (
          <LeaveForm doctorId={doctor.id} doctorName={name} today={data.today} editing={view.editing} templatesReady={templatesReady} busy={busy} setBusy={setBusy} onCancel={() => setView({ kind: 'list' })} onDone={done} />
        )}
        {view.kind === 'cancel' && (
          <CancelForm
            doctorName={name}
            title={fmtRange(view.leave.startDate, view.leave.endDate)}
            affected={view.leave.counts.affected}
            busy={busy}
            setBusy={setBusy}
            onBack={() => setView({ kind: 'list' })}
            run={(notify) => api<Leave>(`/api/healthcare/leaves/${view.leave.id}/cancel`, { method: 'POST', json: { notify } })}
            onDone={done}
          />
        )}
        {view.kind === 'release' && (
          <CancelForm
            doctorName={name}
            title={fmtDay(view.date)}
            affected={null}
            busy={busy}
            setBusy={setBusy}
            onBack={() => setView({ kind: 'list' })}
            run={(notify) => api<Leave>(`/api/healthcare/doctors/${doctor.id}/leaves/release`, { method: 'POST', json: { date: view.date, notify } })}
            onDone={done}
          />
        )}

        {view.kind === 'list' && (
          <>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {error ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-[13px]">{error} <button type="button" className="font-medium text-primary hover:underline" onClick={() => void load()}>Retry</button></p>
              ) : !data ? (
                <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/60" />)}</div>
              ) : (
                <>
                  {live.length === 0 && data.profileDates.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border p-6 text-center">
                      <CalendarOff className="mx-auto mb-2 size-7 text-muted-foreground/50" />
                      <p className="text-[13px] font-medium">No leave planned</p>
                      <p className="mx-auto mt-0.5 max-w-sm text-xs text-muted-foreground">Add an emergency leave to close {name}&apos;s booking slots, cancel what is booked and tell those patients on WhatsApp.</p>
                    </div>
                  )}
                  {live.map((l) => (
                    <LeaveRow
                      key={l.id}
                      leave={l}
                      open={open === l.id || (open === null && live.length === 1)}
                      busy={busy}
                      onToggle={() => setOpen((cur) => (cur === l.id || (cur === null && live.length === 1) ? '' : l.id))}
                      onEdit={() => setView({ kind: 'form', editing: l })}
                      onCancel={() => setView({ kind: 'cancel', leave: l })}
                      onResend={() => void resend(l)}
                    />
                  ))}

                  {data.profileDates.length > 0 && (
                    <section className="space-y-1.5">
                      <p className={labelCls}>Off-days from the doctor&apos;s profile</p>
                      <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                        {data.profileDates.map((d) => (
                          <li key={d.date} className="flex items-center justify-between gap-2 px-3 py-1.5 text-[12px]">
                            <span className="min-w-0 truncate"><span className="font-medium">{fmtDay(d.date)}</span> <span className="text-muted-foreground">· {d.reason}</span></span>
                            <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs" onClick={() => setView({ kind: 'release', date: d.date })}><RotateCcw className="size-3" /> Cancel leave</Button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {past.length > 0 && (
                    <section className="space-y-2">
                      <p className={labelCls}>Earlier</p>
                      {past.map((l) => (
                        <LeaveRow key={l.id} leave={l} open={open === l.id} busy={busy} onToggle={() => setOpen((cur) => (cur === l.id ? '' : l.id))} onResend={() => void resend(l)} />
                      ))}
                    </section>
                  )}
                </>
              )}
            </div>
            <div className="flex shrink-0 justify-between gap-2 border-t border-border bg-muted/30 px-5 py-3">
              <Button size="sm" variant="outline" onClick={onClose}>Close</Button>
              <Button size="sm" className="gap-1.5" disabled={!data} onClick={() => setView({ kind: 'form', editing: null })}><Plus className="size-3.5" /> Add emergency leave</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── one leave ────────────────────────────────────────────────────────

function LeaveRow({ leave: l, open, busy, onToggle, onEdit, onCancel, onResend }: { leave: Leave; open: boolean; busy: boolean; onToggle: () => void; onEdit?: () => void; onCancel?: () => void; onResend: () => void }) {
  const c = l.counts;
  const summary =
    c.affected === 0
      ? 'No appointments were booked'
      : l.status === 'cancelled'
        ? `${c.reinstated} of ${plural(c.affected, 'appointment')} reinstated${c.toldBack ? `, ${c.toldBack} told on WhatsApp` : ''}`
        : `${plural(c.affected, 'appointment')} cancelled${c.told ? `, ${c.told} told on WhatsApp` : ''}${c.reinstated ? `, ${c.reinstated} reinstated` : ''}`;
  return (
    <section className={cn('rounded-xl border', l.phase === 'ongoing' ? 'border-rose-500/40' : 'border-border/70')}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 p-3 text-left">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', l.phase === 'ongoing' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-muted text-muted-foreground')}>
          {l.kind === 'emergency' ? <Siren className="size-4" /> : <CalendarOff className="size-4" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold">{fmtRange(l.startDate, l.endDate)}</span>
            <Chip tone={PHASE[l.phase].tone}>{PHASE[l.phase].label}</Chip>
            {c.pending > 0 && <Chip tone="grey"><Loader2 className="size-2.5 animate-spin" /> Sending {c.pending}</Chip>}
            {c.untold > 0 && <Chip tone="amber"><Phone className="size-2.5" /> Call {c.untold}</Chip>}
          </span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">{summary}{l.reason ? ` · ${l.reason}` : ''}</span>
        </span>
        {c.affected > 0 && <ChevronDown className={cn('mt-1 size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />}
      </button>

      {open && c.affected > 0 && (
        <ul className="max-h-64 divide-y divide-border/60 overflow-y-auto border-t border-border/60">
          {l.appointments.map((a) => {
            const s = appointmentState(a);
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-[12px]">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{a.patient}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {fmtDay(a.date)} · {fmtTime(a.time)}
                    {a.phone && <> · <a href={`tel:+${a.phone.replace(/\D/g, '')}`} className="text-primary hover:underline">+{a.phone.replace(/\D/g, '')}</a></>}
                  </span>
                </span>
                <Chip tone={s.tone} title={s.detail ?? undefined}>{s.label}</Chip>
              </li>
            );
          })}
        </ul>
      )}

      {(onEdit || onCancel || c.retryable > 0) && (
        <div className="flex flex-wrap justify-end gap-1.5 border-t border-border/60 px-3 py-2">
          {c.retryable > 0 && <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs" disabled={busy} onClick={onResend}><RefreshCw className={cn('size-3', busy && 'animate-spin')} /> Resend {c.retryable}</Button>}
          {onEdit && <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" disabled={busy} onClick={onEdit}><Pencil className="size-3" /> Change dates</Button>}
          {onCancel && <Button size="sm" className="h-7 gap-1 px-2 text-xs" disabled={busy} onClick={onCancel}><RotateCcw className="size-3" /> Cancel leave &amp; reinstate</Button>}
        </div>
      )}
    </section>
  );
}

// ── add / change ─────────────────────────────────────────────────────

function NotifySwitch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-border/70 p-3">
      <span className="flex items-start gap-2.5">
        <MessageCircle className={cn('mt-0.5 size-4 shrink-0', on ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')} />
        <span>
          <span className="block text-[13px] font-medium">{label}</span>
          <span className="block text-[11px] text-muted-foreground">{hint}</span>
        </span>
      </span>
      <Switch checked={on} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

function LeaveForm({
  doctorId,
  doctorName,
  today,
  editing,
  templatesReady,
  busy,
  setBusy,
  onCancel,
  onDone,
}: {
  doctorId: string;
  doctorName: string;
  today: string;
  editing: Leave | null;
  templatesReady: boolean;
  busy: boolean;
  setBusy: (b: boolean) => void;
  onCancel: () => void;
  onDone: (leave: Leave, message: string) => Promise<void>;
}) {
  const [startDate, setStart] = useState(editing?.startDate ?? today);
  const [endDate, setEnd] = useState(editing?.endDate ?? today);
  const [reason, setReason] = useState(editing?.reason ?? '');
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ key: string; data: LeavePreview } | null>(null);

  const key = `${startDate}|${endDate}`;
  const valid = Boolean(startDate && endDate && endDate >= startDate && endDate >= today);
  const shown = preview?.key === key ? preview.data : null;

  // Who this would affect, refreshed as the dates change.
  useEffect(() => {
    if (!valid) return;
    let live = true;
    const t = window.setTimeout(() => {
      api<LeavePreview>(`/api/healthcare/doctors/${doctorId}/leaves/preview?startDate=${startDate}&endDate=${endDate}`)
        .then((data) => { if (live) { setPreview({ key, data }); setError(null); } })
        .catch((e: Error) => { if (live) setError(e.message); });
    }, 250);
    return () => { live = false; window.clearTimeout(t); };
  }, [doctorId, startDate, endDate, key, valid]);

  const released = useMemo(() => {
    if (!editing) return 0;
    return editing.appointments.filter((a) => a.outcome === 'cancelled' && a.date >= today && (a.date < startDate || a.date > endDate)).length;
  }, [editing, startDate, endDate, today]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return setError('The last day cannot be before the first day.');
    setBusy(true);
    setError(null);
    try {
      const json = { startDate, endDate, reason: reason.trim() || null, notify };
      const leave = editing
        ? await api<Leave>(`/api/healthcare/leaves/${editing.id}`, { method: 'PATCH', json })
        : await api<Leave>(`/api/healthcare/doctors/${doctorId}/leaves`, { method: 'POST', json: { ...json, kind: 'emergency' } });
      await onDone(leave, editing ? 'Leave changed.' : `${doctorName} is now on leave.${leave.counts.affected ? ` ${plural(leave.counts.affected, 'appointment')} cancelled.` : ''}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1" htmlFor="leave-start">
            <span className={labelCls}>First day</span>
            <Input id="leave-start" type="date" required min={editing && editing.startDate < today ? editing.startDate : today} value={startDate} className={fieldCls} onChange={(e) => { setStart(e.target.value); if (e.target.value > endDate) setEnd(e.target.value); }} />
          </label>
          <label className="block space-y-1" htmlFor="leave-end">
            <span className={labelCls}>Last day</span>
            <Input id="leave-end" type="date" required min={startDate > today ? startDate : today} value={endDate} className={fieldCls} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <label className="block space-y-1" htmlFor="leave-reason">
          <span className={labelCls}>Reason (only your team sees this)</span>
          <Input id="leave-reason" value={reason} maxLength={200} placeholder="Family emergency, unwell…" className={fieldCls} onChange={(e) => setReason(e.target.value)} />
        </label>

        <div className="rounded-lg border border-border/70">
          <p className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] font-medium">
            <span>{editing ? 'Newly cancelled appointments' : 'Appointments that will be cancelled'}</span>
            <span className="tabular-nums">{shown ? shown.total : valid ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : '–'}</span>
          </p>
          {shown && shown.total > 0 && (
            <ul className="max-h-44 divide-y divide-border/60 overflow-y-auto border-t border-border/60">
              {shown.appointments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-3 py-1.5 text-[12px]">
                  <span className="min-w-0 truncate"><span className="font-medium">{a.patient}</span> <span className="text-muted-foreground">· {fmtDay(a.date)}, {fmtTime(a.time)}</span></span>
                  {!a.canMessage && <Chip tone="amber">Needs a call</Chip>}
                </li>
              ))}
            </ul>
          )}
          {shown && shown.total === 0 && <p className="border-t border-border/60 px-3 py-2 text-[11px] text-muted-foreground">{editing ? 'No further bookings on these days.' : 'Nobody is booked on these days. New bookings will be closed.'}</p>}
        </div>
        {released > 0 && <p className="text-[12px] text-emerald-700 dark:text-emerald-400">{plural(released, 'appointment')} outside the new dates will be reinstated.</p>}

        <NotifySwitch on={notify} onChange={setNotify} label="Tell patients on WhatsApp" hint={shown && shown.total > shown.messageable ? `${shown.total - shown.messageable} of them cannot be messaged; they are marked for a call.` : 'Each patient gets one message and can reply to rebook.'} />
        {notify && !templatesReady && (
          <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> The leave templates are not approved by Meta yet. Patients who have not messaged in the last 24 hours may not be reached.
          </p>
        )}
        {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>}
      </div>
      <div className="flex shrink-0 justify-between gap-2 border-t border-border bg-muted/30 px-5 py-3">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onCancel}>Back</Button>
        <Button type="submit" size="sm" className="gap-1.5" disabled={busy || !valid}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <CalendarPlus className="size-3.5" />} {editing ? 'Save changes' : shown?.total ? `Add leave & cancel ${shown.total}` : 'Add leave'}
        </Button>
      </div>
    </form>
  );
}

// ── cancel & reinstate ───────────────────────────────────────────────

function CancelForm({
  doctorName,
  title,
  affected,
  busy,
  setBusy,
  run,
  onBack,
  onDone,
}: {
  doctorName: string;
  title: string;
  affected: number | null;
  busy: boolean;
  setBusy: (b: boolean) => void;
  run: (notify: boolean) => Promise<Leave>;
  onBack: () => void;
  onDone: (leave: Leave, message: string) => Promise<void>;
}) {
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      const leave = await run(notify);
      const c = leave.counts;
      await onDone(leave, c.affected ? `Leave cancelled. ${c.reinstated} of ${plural(c.affected, 'appointment')} reinstated.` : 'Leave cancelled.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
          <p className="text-[13px] font-semibold">{title}</p>
          <p className="text-[11px] text-muted-foreground">{doctorName}{affected !== null ? ` · ${plural(affected, 'appointment')} affected` : ''}</p>
        </div>
        <ul className="space-y-1.5 text-[12px] text-muted-foreground">
          <li>• {doctorName}&apos;s slots on these days open for booking again.</li>
          <li>• Cancelled appointments go back to their original time.</li>
          <li>• Patients who already rebooked, and times that have passed, stay as they are.</li>
        </ul>
        <NotifySwitch on={notify} onChange={setNotify} label="Tell patients on WhatsApp" hint="Reinstated patients are told their appointment is back on." />
        {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{error}</p>}
      </div>
      <div className="flex shrink-0 justify-between gap-2 border-t border-border bg-muted/30 px-5 py-3">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onBack}>Keep leave</Button>
        <Button type="button" size="sm" className="gap-1.5" disabled={busy} onClick={() => void go()}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />} Cancel leave &amp; reinstate
        </Button>
      </div>
    </>
  );
}
