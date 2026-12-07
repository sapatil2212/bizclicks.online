'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarCheck, CalendarPlus, ChevronDown, ClipboardCheck, Loader2, MessageCircle, RotateCcw, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/lib/campaigns/api';
import { CLOSE_REASON_LABEL, CLOSE_REASONS, type CloseReason, type FollowUpState } from '@/lib/healthcare/follow-up';

export interface FollowUpItem {
  consultationId: string;
  contactId: string;
  name: string;
  phone: string | null;
  doctor: { id: string; name: string } | null;
  date: string;
  state: FollowUpState;
  overdue: boolean;
  booking: { date: string; time: string } | null;
  invite: { at: string; by: string | null; channel: string | null; date: string | null; expiresAt: string | null; reminded: boolean } | null;
  noReply: boolean;
  closed: { reason: string | null; note: string | null; by: string | null; via: string | null; at: string | null } | null;
  canMessage: boolean;
  actions: { close: boolean; book: boolean; invite: boolean; reopen: boolean };
}

interface Detail {
  date: string;
  state: FollowUpState;
  doctor: { id: string; name: string } | null;
  patient: { name: string; phone: string | null };
  dueDay: { date: string; slots: string[]; closedReason: string | null } | null;
  offer: { date: string; slots: string[]; moved: boolean } | null;
  whatsapp: { consent: boolean; phone: boolean; assistantOn: boolean };
}

const fmtDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const fmtWhen = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const drName = (n?: string | null) => (n ? (/^dr\.?\s/i.test(n) ? n : `Dr. ${n}`) : '');

const BADGE: Record<FollowUpState, { label: string; cls: string }> = {
  due: { label: 'Due', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  overdue: { label: 'Overdue', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400' },
  invited: { label: 'Invited · waiting for patient', cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-400' },
  booked: { label: 'Booked', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  closed: { label: 'Closed', cls: 'bg-muted text-muted-foreground' },
};

function statusLine(f: FollowUpItem): string {
  if (f.state === 'booked' && f.booking) return `Booked for ${fmtDate(f.booking.date)} · ${fmtTime(f.booking.time)}`;
  if (f.state === 'invited' && f.invite) {
    const via = f.invite.channel === 'template' ? 'template' : 'slot list';
    return `WhatsApp ${via} sent ${fmtWhen(f.invite.at)}${f.invite.by ? ` by ${f.invite.by}` : ''}${f.invite.date && f.invite.date !== f.date ? ` (offered ${fmtDate(f.invite.date)})` : ''}${f.invite.reminded ? ' · reminded once' : ''}`;
  }
  if (f.state === 'closed' && f.closed) {
    const reason = CLOSE_REASON_LABEL[f.closed.reason as CloseReason] ?? f.closed.reason ?? 'Closed';
    const by = f.closed.via === 'whatsapp' ? 'by the patient on WhatsApp' : f.closed.by ? `by ${f.closed.by}` : '';
    return `${reason}${f.closed.note && f.closed.via !== 'whatsapp' ? ` (“${f.closed.note}”)` : ''} · closed ${by}${f.closed.at ? ` · ${fmtWhen(f.closed.at)}` : ''}`;
  }
  if (f.noReply) return `No reply to the WhatsApp invitation${f.invite?.reminded ? ' (reminded once)' : ''}. Call the patient or book here.`;
  return f.state === 'overdue' ? 'Follow-up date has passed with no booking.' : 'Not booked yet.';
}

export function FollowUpsPanel({ items, closed, onChanged, onPatient }: { items: FollowUpItem[]; closed: FollowUpItem[]; onChanged: () => void | Promise<void>; onPatient: (contactId: string) => void }) {
  const [closing, setClosing] = useState<FollowUpItem | null>(null);
  const [booking, setBooking] = useState<FollowUpItem | null>(null);
  const [inviting, setInviting] = useState<FollowUpItem | null>(null);
  const [showClosed, setShowClosed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  if (!items.length && !closed.length) return null;
  const open = items.filter((f) => f.state !== 'booked').length;

  const reopen = async (f: FollowUpItem) => {
    setBusy(f.consultationId);
    try {
      await api(`/api/healthcare/follow-ups/${f.consultationId}/reopen`, { method: 'POST', json: {} });
      toast.success(`${f.name}: follow-up reopened.`);
      await onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const row = (f: FollowUpItem) => (
    <li key={f.consultationId} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <button type="button" onClick={() => onPatient(f.contactId)} className="truncate text-[13px] font-medium hover:underline">{f.name}</button>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${BADGE[f.state].cls}`}>
            <span className="size-1.5 rounded-full bg-current" />
            {BADGE[f.state].label}
          </span>
          {f.noReply && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">No reply</span>}
        </div>
        <p className="truncate text-[11px] text-muted-foreground">
          Follow-up {fmtDate(f.date)}{f.doctor ? ` · ${drName(f.doctor.name)}` : ''} · {statusLine(f)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {f.actions.book && (
          <Button size="sm" variant="outline" className="h-7 gap-1 text-[12px]" disabled={!f.doctor} title={f.doctor ? 'Pick a free time and book it now' : 'No doctor on this consultation'} onClick={() => setBooking(f)}>
            <CalendarPlus className="size-3.5" /> Book now
          </Button>
        )}
        {f.actions.invite && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-[12px]"
            disabled={!f.canMessage || !f.doctor}
            title={f.canMessage ? 'Send the free times on WhatsApp; the patient picks one and it is booked' : 'No WhatsApp consent or number for this patient'}
            onClick={() => setInviting(f)}
          >
            <MessageCircle className="size-3.5" /> {f.noReply ? 'Invite again' : 'Ask on WhatsApp'}
          </Button>
        )}
        {f.actions.close && (
          <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-foreground" title="Close this follow-up" aria-label={`Close follow-up for ${f.name}`} onClick={() => setClosing(f)}>
            <X className="size-3.5" />
          </Button>
        )}
        {f.actions.reopen && (
          <Button size="sm" variant="ghost" className="h-7 gap-1 text-[12px]" disabled={busy === f.consultationId} onClick={() => void reopen(f)}>
            {busy === f.consultationId ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />} Reopen
          </Button>
        )}
      </div>
    </li>
  );

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold"><ClipboardCheck className="size-3.5 text-amber-600" /> Follow-ups due ({open})</p>
        {closed.length > 0 && (
          <button type="button" onClick={() => setShowClosed((v) => !v)} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
            {showClosed ? 'Hide' : 'Show'} closed ({closed.length}) <ChevronDown className={`size-3 transition-transform ${showClosed ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
      {items.length > 0 ? (
        <ul className="mt-2 divide-y divide-border/60 border-t border-border/60">{items.map(row)}</ul>
      ) : (
        <p className="px-3.5 pb-3 pt-1 text-[11px] text-muted-foreground">No follow-ups waiting.</p>
      )}
      {showClosed && closed.length > 0 && <ul className="divide-y divide-border/60 border-t border-border/60 bg-background/40 opacity-80">{closed.map(row)}</ul>}

      {closing && <CloseDialog item={closing} onClose={() => setClosing(null)} onDone={async () => { setClosing(null); await onChanged(); }} />}
      {booking && <BookDialog item={booking} onClose={() => setBooking(null)} onDone={async () => { setBooking(null); await onChanged(); }} />}
      {inviting && <InviteDialog item={inviting} onClose={() => setInviting(null)} onDone={async () => { setInviting(null); await onChanged(); }} />}
    </div>
  );
}

function Shell({ title, subtitle, children, footer, onClose, busy }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode; onClose: () => void; busy: boolean }) {
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[460px]">
        <div className="px-5 pb-4 pt-5">
          <DialogTitle className="text-[15px] font-semibold">{title}</DialogTitle>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>
          <div className="mt-4 space-y-3 text-[13px]">{children}</div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-5 py-3 sm:flex-row sm:justify-end">{footer}</div>
      </DialogContent>
    </Dialog>
  );
}

const subtitleOf = (f: FollowUpItem) => `${f.name} · follow-up ${fmtDate(f.date)}${f.doctor ? ` · ${drName(f.doctor.name)}` : ''}`;

function CloseDialog({ item, onClose, onDone }: { item: FollowUpItem; onClose: () => void; onDone: () => void | Promise<void> }) {
  const [reason, setReason] = useState<CloseReason>('not_needed');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await api(`/api/healthcare/follow-ups/${item.consultationId}/close`, { method: 'POST', json: { reason, note: note.trim() || undefined } });
      toast.success(`${item.name}: follow-up closed.`);
      await onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell
      title="Close this follow-up?"
      subtitle={subtitleOf(item)}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button size="sm" className="gap-1.5" onClick={() => void save()} disabled={busy || (reason === 'other' && !note.trim())}>
            {busy && <Loader2 className="size-3.5 animate-spin" />} Close follow-up
          </Button>
        </>
      }
    >
      <fieldset className="space-y-1.5">
        <legend className="mb-1 text-[12px] font-medium">Reason</legend>
        {CLOSE_REASONS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2">
            <input type="radio" name="close-reason" className="rx-check" checked={reason === r} onChange={() => setReason(r)} /> {CLOSE_REASON_LABEL[r]}
          </label>
        ))}
      </fieldset>
      <label className="block space-y-1">
        <span className="text-[12px] font-medium">Note {reason === 'other' ? '' : <span className="font-normal text-muted-foreground">(optional)</span>}</span>
        <Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className="h-8 text-[13px] md:text-[13px]" placeholder="e.g. Seen at another branch" />
      </label>
      {item.state === 'invited' && <p className="text-[12px] text-muted-foreground">The WhatsApp invitation is withdrawn: a later reply from the patient is answered as a normal chat.</p>}
      <p className="text-[12px] text-muted-foreground">It stays closed (with your name and the time) until someone reopens it.</p>
    </Shell>
  );
}

function useDetail(id: string) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    api<Detail>(`/api/healthcare/follow-ups/${id}`)
      .then((r) => { if (!off) setDetail(r.data); })
      .catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, [id]);
  return { detail, error };
}

function BookDialog({ item, onClose, onDone }: { item: FollowUpItem; onClose: () => void; onDone: () => void | Promise<void> }) {
  const { detail, error } = useDetail(item.consultationId);
  const [date, setDate] = useState<string>('');
  const [day, setDay] = useState<{ slots: string[]; closedReason: string | null } | null>(null);
  const [loadingDay, setLoadingDay] = useState(false);
  const [time, setTime] = useState<string | null>(null);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  // Start on the follow-up date, or the nearest day with free times when it has none.
  useEffect(() => {
    if (!detail || date) return;
    setDate(detail.dueDay?.slots.length ? detail.dueDay.date : (detail.offer?.date ?? detail.dueDay?.date ?? item.date));
  }, [detail, date, item.date]);

  useEffect(() => {
    if (!date || !item.doctor) return;
    let off = false;
    setLoadingDay(true);
    setTime(null);
    api<{ days: Array<{ date: string; slots: string[]; closedReason: string | null }> }>(`/api/appointments/availability?${new URLSearchParams({ doctorId: item.doctor.id, from: date, days: '1' })}`)
      .then((r) => { if (!off) setDay(r.data.days.find((d) => d.date === date) ?? { slots: [], closedReason: 'Not available on this date.' }); })
      .catch((e: Error) => { if (!off) setDay({ slots: [], closedReason: e.message }); })
      .finally(() => { if (!off) setLoadingDay(false); });
    return () => { off = true; };
  }, [date, item.doctor, reload]);

  const book = async () => {
    if (!time) return;
    setBusy(true);
    try {
      const res = await api<{ appointment: { token: number | null; ref: string } }>(`/api/healthcare/follow-ups/${item.consultationId}/book`, { method: 'POST', json: { date, time, notify } });
      toast.success(`${item.name}: follow-up booked for ${fmtDate(date)} · ${fmtTime(time)}.`, { description: `${res.data.appointment.ref}${res.data.appointment.token ? ` · Token ${res.data.appointment.token}` : ''}` });
      await onDone();
    } catch (e) {
      toast.error((e as Error).message, { duration: 8000 });
      // Taken meanwhile (or the doctor went on leave): show the times still free.
      setReload((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const canNotify = Boolean(detail?.whatsapp.consent && detail.whatsapp.phone);
  return (
    <Shell
      title="Book the follow-up"
      subtitle={subtitleOf(item)}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button size="sm" className="gap-1.5" onClick={() => void book()} disabled={busy || !time}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <CalendarCheck className="size-3.5" />} {time ? `Book ${fmtTime(time)}` : 'Pick a time'}
          </Button>
        </>
      }
    >
      {error ? (
        <p className="text-[12px] text-destructive">{error}</p>
      ) : (
        <>
          <label className="flex items-center gap-2">
            <span className="w-12 text-[12px] font-medium">Date</span>
            <Input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="h-8 w-[160px] text-[13px] md:text-[13px]" disabled={!detail} />
            {date && date !== item.date && <span className="text-[11px] text-muted-foreground">(advised {fmtDate(item.date)})</span>}
          </label>
          <div>
            <p className="mb-1.5 text-[12px] font-medium">Free times with {drName(item.doctor?.name)}</p>
            {!detail || loadingDay || !day ? (
              <div className="h-16 animate-pulse rounded-lg bg-muted/70" />
            ) : day.slots.length ? (
              <div className="grid max-h-48 grid-cols-4 gap-1.5 overflow-y-auto pr-1">
                {day.slots.map((t) => (
                  <button key={t} type="button" onClick={() => setTime(t)} className={`rounded-md border px-1.5 py-1 text-[12px] tabular-nums transition-colors ${time === t ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent'}`}>
                    {fmtTime(t)}
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[12px] text-muted-foreground">
                No free times on {fmtDate(date)}{day.closedReason ? `: ${day.closedReason}` : '.'}
                {detail.offer && detail.offer.date !== date && (
                  <>
                    {' '}
                    <button type="button" className="font-medium text-primary hover:underline" onClick={() => setDate(detail.offer!.date)}>Nearest free day: {fmtDate(detail.offer.date)}</button>
                  </>
                )}
              </p>
            )}
          </div>
          <label className={`flex items-center gap-2 text-[12px] ${canNotify ? 'cursor-pointer' : 'text-muted-foreground'}`}>
            <input type="checkbox" className="rx-check" checked={canNotify && notify} disabled={!canNotify} onChange={(e) => setNotify(e.target.checked)} />
            {canNotify ? 'Send the WhatsApp confirmation (token and booking ID)' : 'No WhatsApp confirmation: the patient has not agreed to WhatsApp messages'}
          </label>
          {item.state === 'invited' && <p className="text-[12px] text-muted-foreground">The WhatsApp invitation is withdrawn once this is booked.</p>}
        </>
      )}
    </Shell>
  );
}

function InviteDialog({ item, onClose, onDone }: { item: FollowUpItem; onClose: () => void; onDone: () => void | Promise<void> }) {
  const { detail, error } = useDetail(item.consultationId);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const res = await api<{ channel: 'list' | 'template'; date: string; slots: number }>(`/api/healthcare/follow-ups/${item.consultationId}/invite`, { method: 'POST', json: {} });
      toast.success(`Invitation sent to ${item.name} on WhatsApp.`, {
        description: res.data.channel === 'list' ? `${res.data.slots} free times on ${fmtDate(res.data.date)}; the patient picks one and it is booked.` : 'Sent as the approved template; the free times go out when the patient replies.',
      });
      await onDone();
    } catch (e) {
      toast.error((e as Error).message, { duration: 10000 });
    } finally {
      setBusy(false);
    }
  };
  const w = detail?.whatsapp;
  const blocker = !w ? null : !w.phone ? 'This patient has no WhatsApp number.' : !w.consent ? 'The patient has not agreed to WhatsApp messages.' : !w.assistantOn ? "The WhatsApp AI assistant is off, so nobody would read the patient's answer. Turn it on in AI Settings, or book here." : !detail?.offer ? `${drName(item.doctor?.name)} has no free times in the next two weeks.` : null;
  return (
    <Shell
      title="Ask the patient on WhatsApp"
      subtitle={subtitleOf(item)}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button size="sm" className="gap-1.5" onClick={() => void send()} disabled={busy || !detail || Boolean(blocker)}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <MessageCircle className="size-3.5" />} Send invitation
          </Button>
        </>
      }
    >
      {error ? (
        <p className="text-[12px] text-destructive">{error}</p>
      ) : !detail ? (
        <div className="h-20 animate-pulse rounded-lg bg-muted/70" />
      ) : blocker ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-[12px]">{blocker}</p>
      ) : (
        <>
          <p>
            {item.name} gets {drName(item.doctor?.name)}&apos;s free times for <b>{fmtDate(detail.offer!.date)}</b> ({detail.offer!.slots.length} free)
            {detail.offer!.moved ? <span className="text-muted-foreground"> — {fmtDate(item.date)} has no free times, so the nearest free day is offered</span> : null}.
          </p>
          <ul className="list-disc space-y-1 pl-4 text-[12px] text-muted-foreground">
            <li>When they pick a time it is booked straight away, with a token and the usual confirmation.</li>
            <li>If that time was taken meanwhile, they get the remaining times; they can also ask for another day.</li>
            <li>If they have not messaged the clinic in 24 hours, the approved “Follow-up visit due” template goes out instead and the times follow their reply.</li>
            <li>No reply in a day: one reminder. Still nothing: the follow-up comes back here marked “No reply”.</li>
          </ul>
        </>
      )}
    </Shell>
  );
}
