'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, CalendarDays, CheckCircle2, ClipboardList, Clock, MessageSquare, MonitorPlay, RefreshCw, Stethoscope, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { api } from '@/components/healthcare/api';
import { useAuth } from '@/hooks/use-auth';
import { getSocket } from '@/lib/socket';
import type { StaffFeature } from '@/lib/auth/staff-access';

interface Overview {
  today: string;
  clinicName: string;
  staff: { name: string; roleLabel: string; shift: string | null; features: StaffFeature[] };
  day: {
    total: number;
    waiting: number;
    withDoctor: number;
    done: number;
    cancelled: number;
    upcoming: number;
    items: Array<{ id: string; time: string; patient: string; doctor: string | null; token: number | null; state: string }>;
  } | null;
}

const STATE: Record<string, { label: string; cls: string }> = {
  waiting: { label: 'Waiting', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  with_doctor: { label: 'With doctor', cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-400' },
  done: { label: 'Done', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  no_show: { label: 'No-show', cls: 'bg-muted text-muted-foreground' },
};

const LINKS: Array<{ feature: StaffFeature; href: string; label: string; sub: string; icon: typeof Clock }> = [
  { feature: 'appointments', href: '/healthcare/appointments', label: 'Appointments', sub: 'Today and upcoming visits', icon: CalendarDays },
  { feature: 'live_queue', href: '/healthcare/live-queue', label: 'Live queue', sub: 'Call the next patient', icon: MonitorPlay },
  { feature: 'patients', href: '/healthcare/patients', label: 'Patients', sub: 'Find a patient', icon: ClipboardList },
  { feature: 'inbox', href: '/inbox', label: 'Inbox', sub: 'WhatsApp chats', icon: MessageSquare },
];

const fmtTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) ? `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}` : t;
};

function Kpi({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Clock }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
      <div className="flex items-center justify-between">
        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon className="size-3.5" /></span>
      </div>
      <p className="mt-1 text-xl font-bold leading-tight tabular-nums">{value.toLocaleString()}</p>
    </div>
  );
}

/** Dashboard for a clinic staff login: today at the clinic, and their own shortcuts. */
export function StaffDashboard() {
  const { profile } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const tenantId = profile?.tenant_id ?? null;

  const load = useCallback(async () => {
    try {
      setData(await api<Overview>('/api/healthcare/me/staff', { cache: 'no-store' }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    // Async fetch; state is set after the network resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 60_000);
    return () => window.clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!tenantId) return;
    const socket = getSocket();
    const join = () => socket.emit('join-tenant', tenantId);
    const onChange = () => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void load(), 1500);
    };
    if (!socket.connected) socket.connect();
    else join();
    socket.on('connect', join);
    socket.on('appointments:changed', onChange);
    return () => {
      socket.off('connect', join);
      socket.off('appointments:changed', onChange);
    };
  }, [tenantId, load]);

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <p className="text-sm">{error}</p>
        <Button size="sm" variant="outline" className="mt-3" onClick={() => void load()}>Retry</Button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="space-y-5">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-muted" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-muted/60" />)}</div>
        <div className="h-80 animate-pulse rounded-2xl bg-muted/50" />
      </div>
    );
  }

  const { staff, day } = data;
  const links = LINKS.filter((l) => staff.features.includes(l.feature));
  // Who still needs attention first: waiting, then with the doctor.
  const active = (day?.items ?? []).filter((i) => i.state === 'waiting' || i.state === 'with_doctor');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {staff.name.split(' ')[0]}</h1>
          <p className="text-sm text-muted-foreground">{[staff.roleLabel, data.clinicName, staff.shift].filter(Boolean).join(' · ')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} className="gap-1.5"><RefreshCw className="size-3.5" /> Refresh</Button>
      </div>

      {day && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          <Kpi label="Today" value={day.total} icon={CalendarCheck} />
          <Kpi label="Waiting" value={day.waiting} icon={Users} />
          <Kpi label="With doctor" value={day.withDoctor} icon={Stethoscope} />
          <Kpi label="Done" value={day.done} icon={CheckCircle2} />
          <Kpi label="Upcoming" value={day.upcoming} icon={CalendarDays} />
        </div>
      )}

      {links.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3 transition-colors hover:border-primary/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><l.icon className="size-4" /></span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{l.label}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{l.sub}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {day && (
        <section className="rounded-2xl border border-border/70 bg-card p-5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">In the clinic today</h2>
            {staff.features.includes('appointments') && <Link href="/healthcare/appointments" className="text-xs font-medium text-primary hover:underline">All appointments</Link>}
          </div>
          {active.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">{day.total ? 'Nobody is waiting right now.' : 'No appointments booked for today.'}</p>
          ) : (
            <ul className="max-h-96 divide-y divide-border/60 overflow-y-auto">
              {active.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold tabular-nums">{i.token ?? '–'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{i.patient}</span>
                    <span className="flex items-center gap-1 truncate text-xs text-muted-foreground"><Clock className="size-3 shrink-0" /> {fmtTime(i.time)}{i.doctor ? ` · ${i.doctor}` : ''}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATE[i.state]?.cls ?? STATE.no_show.cls}`}>{STATE[i.state]?.label ?? i.state}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
