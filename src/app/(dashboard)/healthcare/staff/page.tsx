'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CalendarClock, CalendarOff, Languages, Mail, Pencil, Phone, Plus, Search, Stethoscope, UserPlus, UserRound, Users, Wrench, X } from 'lucide-react';

import { DoctorLoginAccess } from '@/components/healthcare/doctor-login-access';
import { api } from '@/components/healthcare/api';
import { DoctorCard, Photo, StaffCard } from '@/components/staff/cards';
import { LeaveDialog } from '@/components/staff/leave-dialog';
import { LeaveTemplates } from '@/components/staff/leave-templates';
import { StaffFormDialog } from '@/components/staff/staff-form-dialog';
import { drName, fmtDay, plural, type Directory, type DoctorCardData, type StaffMember } from '@/components/staff/types';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { describeDay, WEEKDAYS } from '@/lib/healthcare/schedule';
import { getSocket } from '@/lib/socket';
import { cn } from '@/lib/utils';

type Tab = 'all' | 'doctors' | 'reception' | 'billing';

/** Clinic → Staff & Doctors: everyone who works here, their logins, and doctors' leaves. */
export default function StaffDoctorsPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const tenantId = profile?.tenant_id ?? null;
  const [data, setData] = useState<Directory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [templatesReady, setTemplatesReady] = useState(false);

  const [staffForm, setStaffForm] = useState<{ staff: StaffMember | null } | null>(null);
  const [leaveFor, setLeaveFor] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [loginFor, setLoginFor] = useState<string | null>(null);
  const [deleteDoctor, setDeleteDoctor] = useState<DoctorCardData | null>(null);
  const [deleteStaff, setDeleteStaff] = useState<StaffMember | null>(null);
  const [toggling, setToggling] = useState<StaffMember | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Directory>('/api/healthcare/staff', { cache: 'no-store' }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    // Async fetch; state is set after the network resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Bookings and leaves made elsewhere show up without a refresh.
  useEffect(() => {
    if (!tenantId) return;
    const socket = getSocket();
    let timer = 0;
    const join = () => socket.emit('join-tenant', tenantId);
    const onChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void load(), 1500);
    };
    if (!socket.connected) socket.connect();
    else join();
    socket.on('connect', join);
    socket.on('appointments:changed', onChange);
    return () => {
      window.clearTimeout(timer);
      socket.off('connect', join);
      socket.off('appointments:changed', onChange);
    };
  }, [tenantId, load]);

  const doctors = useMemo(() => data?.doctors ?? [], [data]);
  const staff = useMemo(() => data?.staff ?? [], [data]);
  const term = search.trim().toLowerCase();
  const hit = (...v: Array<string | null | undefined>) => !term || v.some((x) => x?.toLowerCase().includes(term));
  const shownDoctors = tab === 'all' || tab === 'doctors' ? doctors.filter((d) => hit(d.name, d.specialization, d.qualification, d.email, d.phone, d.login?.email, ...d.departments.map((x) => x.name))) : [];
  const shownStaff = tab === 'doctors' ? [] : staff.filter((s) => (tab === 'all' || s.staffRole === tab) && hit(s.name, s.email, s.phone, s.roleLabel, s.employeeCode));

  const TABS: Array<{ id: Tab; label: string; count: number }> = [
    { id: 'all', label: 'Everyone', count: doctors.length + staff.length },
    { id: 'doctors', label: 'Doctors', count: doctors.length },
    { id: 'reception', label: 'Reception / Front Desk', count: staff.filter((s) => s.staffRole === 'reception').length },
    { id: 'billing', label: 'Billing Counter', count: staff.filter((s) => s.staffRole === 'billing').length },
  ];
  const stats = [
    { label: 'Doctors', value: doctors.length, icon: Stethoscope },
    { label: 'Available today', value: doctors.filter((d) => d.status === 'available').length, icon: CalendarClock },
    { label: 'On leave today', value: doctors.filter((d) => d.status === 'on_leave').length, icon: CalendarOff, alert: true },
    { label: 'Staff', value: staff.filter((s) => s.isActive).length, icon: Users },
  ];

  const addDoctor = () => router.push('/healthcare/doctors/add?from=staff');
  const editDoctor = (d: DoctorCardData) => router.push(`/healthcare/doctors/edit/${d.id}?from=staff`);
  const byId = (id: string | null) => doctors.find((d) => d.id === id) ?? null;
  const leaveDoctor = byId(leaveFor);
  const viewed = byId(viewing);
  const loginDoctor = byId(loginFor);

  /** Runs a change, reports it, and reloads. Rethrows so a dialog can stay open. */
  const run = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn();
      toast.success(done);
      await load();
    } catch (e) {
      toast.error((e as Error).message, { duration: 8000 });
      throw e;
    }
  };

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <p className="text-sm">{error}</p>
        <Button size="sm" variant="outline" className="mt-3" onClick={() => void load()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Staff &amp; Doctors</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Everyone who works at {data?.clinicName ?? 'your clinic'}, their logins and doctors&apos; leaves.</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="sm" className="gap-1.5" disabled={!data?.hasClinic} />}>
            <Plus className="size-3.5" /> Add
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={addDoctor}><Stethoscope className="size-4" /> Doctor</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStaffForm({ staff: null })} disabled={!data?.available}><UserPlus className="size-4" /> Staff member</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {data && !data.hasClinic && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <span>Set up your clinic first, then add your doctors and staff here.</span>
          <Button size="sm" render={<Link href="/healthcare/setup" />}>Open Business Setup</Button>
        </div>
      )}
      {data && !data.available && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <Wrench className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">One database update is needed</p>
            <p className="text-xs text-muted-foreground">Doctors work as usual. Staff logins and emergency leaves switch on once your developer applies the latest migration.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
            <div className="flex items-center justify-between">
              <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md', s.alert && s.value ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-primary/10 text-primary')}><s.icon className="size-3.5" /></span>
            </div>
            <p className="mt-1 text-xl font-bold leading-tight tabular-nums">{data ? s.value : '—'}</p>
          </div>
        ))}
      </div>

      {data?.hasClinic && data.available && <LeaveTemplates onReady={setTemplatesReady} />}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex max-w-full overflow-x-auto rounded-xl border border-border/70 bg-card p-1" role="tablist" aria-label="Show">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn('whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors', tab === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent')}>
              {t.label} <span className="tabular-nums opacity-70">{data ? t.count : ''}</span>
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or department" className="h-8 pl-8 pr-8 text-[13px] md:text-[13px]" aria-label="Search staff and doctors" />
          {search && <button type="button" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
      </div>

      {!data ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-44 animate-pulse rounded-xl bg-muted/60" />)}</div>
      ) : (
        <>
          {(tab === 'all' || tab === 'doctors') && (
            <Section title="Doctors" count={shownDoctors.length} show={tab === 'all'}>
              {shownDoctors.length ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {shownDoctors.map((d) => (
                    <DoctorCard key={d.id} d={d} canLeave={data.available} onView={() => setViewing(d.id)} onEdit={() => editDoctor(d)} onLeave={() => setLeaveFor(d.id)} onLogin={() => setLoginFor(d.id)} onDelete={() => setDeleteDoctor(d)} />
                  ))}
                </div>
              ) : (
                <Empty icon={Stethoscope} searching={Boolean(term)} title="No doctors yet" text="Add each doctor with their schedule and, if you like, their own login." action={<Button size="sm" className="gap-1.5" onClick={addDoctor} disabled={!data.hasClinic}><Plus className="size-3.5" /> Add doctor</Button>} />
              )}
            </Section>
          )}
          {tab !== 'doctors' && (
            <Section title="Staff" count={shownStaff.length} show={tab === 'all'}>
              {shownStaff.length ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {shownStaff.map((s) => (
                    <StaffCard key={s.id} s={s} onEdit={() => setStaffForm({ staff: s })} onToggle={() => setToggling(s)} onDelete={() => setDeleteStaff(s)} />
                  ))}
                </div>
              ) : (
                <Empty icon={UserRound} searching={Boolean(term)} title={tab === 'billing' ? 'No billing staff yet' : tab === 'reception' ? 'No front desk staff yet' : 'No staff yet'} text="Give reception and billing their own logins, with only the features they need." action={<Button size="sm" className="gap-1.5" onClick={() => setStaffForm({ staff: null })} disabled={!data.available || !data.hasClinic}><UserPlus className="size-3.5" /> Add staff member</Button>} />
              )}
            </Section>
          )}
        </>
      )}

      {staffForm && <StaffFormDialog staff={staffForm.staff} onClose={() => setStaffForm(null)} onSaved={() => void load()} />}
      {leaveDoctor && <LeaveDialog doctor={leaveDoctor} templatesReady={templatesReady} onClose={() => setLeaveFor(null)} onChanged={() => void load()} />}

      {/* Login access */}
      <Dialog open={Boolean(loginDoctor)} onOpenChange={(o) => { if (!o) { setLoginFor(null); void load(); } }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {loginDoctor && (
            <>
              <DialogHeader>
                <DialogTitle>Login access</DialogTitle>
                <DialogDescription className="text-xs">{drName(loginDoctor.name)} signs in on the normal login page and sees only their own practice.</DialogDescription>
              </DialogHeader>
              <DoctorLoginAccess doctorId={loginDoctor.id} doctorName={drName(loginDoctor.name)} defaultEmail={loginDoctor.email ?? ''} defaultPhone={loginDoctor.phone ?? ''} />
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Doctor profile */}
      <Dialog open={Boolean(viewed)} onOpenChange={(o) => { if (!o) setViewing(null); }}>
        <DialogContent className="sm:max-w-lg">
          {viewed && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3 pr-8">
                  <Photo url={viewed.photoUrl} name={viewed.name} className="size-14" />
                  <div className="min-w-0">
                    <DialogTitle className="truncate">{drName(viewed.name)}</DialogTitle>
                    <DialogDescription className="truncate text-xs">{[viewed.specialization, viewed.qualification, viewed.experience].filter(Boolean).join(' · ') || 'No details yet'}</DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="max-h-[60dvh] space-y-3 overflow-y-auto text-[13px]">
                <dl className="space-y-1.5">
                  {viewed.phone && <div className="flex items-center gap-2"><Phone className="size-3.5 text-muted-foreground" /><dd>{viewed.phone}</dd></div>}
                  {viewed.email && <div className="flex items-center gap-2"><Mail className="size-3.5 text-muted-foreground" /><dd className="truncate">{viewed.email}</dd></div>}
                  {viewed.languages && <div className="flex items-center gap-2"><Languages className="size-3.5 text-muted-foreground" /><dd>{viewed.languages}</dd></div>}
                </dl>
                <p className="text-muted-foreground">Fee {viewed.consultationFee > 0 ? `₹${viewed.consultationFee.toLocaleString('en-IN')}` : 'free'} · {plural(viewed.scheduleSummary.workingDays, 'day')} and {plural(viewed.scheduleSummary.slotsPerWeek, 'slot')} a week</p>
                <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                  {WEEKDAYS.map((w) => (
                    <li key={w} className="flex gap-3 px-3 py-1.5 text-[12px]">
                      <span className="w-9 shrink-0 font-medium">{w.slice(0, 3)}</span>
                      <span className={viewed.schedule.days[w]?.enabled ? 'text-muted-foreground' : 'text-muted-foreground/50'}>{viewed.schedule.days[w]?.enabled ? describeDay(viewed.schedule.days[w]) : 'Off'}</span>
                    </li>
                  ))}
                </ul>
                {viewed.leaves.some((l) => l.date >= (data?.today ?? '')) && (
                  <p className="text-[12px]"><span className="font-medium">Off:</span> <span className="text-muted-foreground">{viewed.leaves.filter((l) => l.date >= (data?.today ?? '')).map((l) => fmtDay(l.date)).join(', ')}</span></p>
                )}
                {viewed.bio && <p className="whitespace-pre-wrap text-[12px] leading-relaxed">{viewed.bio}</p>}
              </div>
              <DialogFooter>
                <Button size="sm" variant="outline" className="gap-1.5" disabled={!data?.available} onClick={() => { setLeaveFor(viewed.id); setViewing(null); }}><CalendarOff className="size-3.5" /> Leaves</Button>
                <Button size="sm" className="gap-1.5" onClick={() => editDoctor(viewed)}><Pencil className="size-3.5" /> Edit</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        isOpen={Boolean(deleteDoctor)}
        onOpenChange={(o) => !o && setDeleteDoctor(null)}
        title="Delete this doctor?"
        description="Their profile, schedule and login are removed."
        details={deleteDoctor ? <span className="font-medium">{drName(deleteDoctor.name)}</span> : undefined}
        notes={['Patients, past visits and prescriptions are kept.', 'A doctor with upcoming appointments cannot be deleted until those are moved or cancelled.']}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => (deleteDoctor ? run(() => api(`/api/healthcare/doctors/${deleteDoctor.id}`, { method: 'DELETE' }), `${drName(deleteDoctor.name)} deleted.`) : undefined)}
      />
      <ConfirmationDialog
        isOpen={Boolean(deleteStaff)}
        onOpenChange={(o) => !o && setDeleteStaff(null)}
        title="Delete this staff member?"
        description="Their login is deleted and they are signed out everywhere."
        details={deleteStaff ? <span><span className="font-medium">{deleteStaff.name}</span> · {deleteStaff.roleLabel}</span> : undefined}
        notes={['Patients and appointments they added are kept.', 'To stop access for a while, suspend the login instead.']}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => (deleteStaff ? run(() => api(`/api/healthcare/staff/${deleteStaff.id}`, { method: 'DELETE' }), `${deleteStaff.name} deleted.`) : undefined)}
      />
      <ConfirmationDialog
        isOpen={Boolean(toggling)}
        onOpenChange={(o) => !o && setToggling(null)}
        title={toggling?.isActive ? 'Suspend this login?' : 'Reactivate this login?'}
        description={toggling?.isActive ? 'They are signed out everywhere and cannot sign in until you reactivate them.' : 'They can sign in again with the same email and password.'}
        details={toggling ? <span><span className="font-medium">{toggling.name}</span> · {toggling.roleLabel}</span> : undefined}
        confirmText={toggling?.isActive ? 'Suspend' : 'Reactivate'}
        variant={toggling?.isActive ? 'destructive' : 'default'}
        icon="warning"
        onConfirm={() => (toggling ? run(() => api(`/api/healthcare/staff/${toggling.id}`, { method: 'PATCH', json: { isActive: !toggling.isActive } }), toggling.isActive ? `${toggling.name} suspended.` : `${toggling.name} reactivated.`) : undefined)}
      />
    </div>
  );
}

function Section({ title, count, show, children }: { title: string; count: number; show: boolean; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      {show && <h2 className="text-[13px] font-semibold">{title} <span className="font-normal tabular-nums text-muted-foreground">{count}</span></h2>}
      {children}
    </section>
  );
}

function Empty({ icon: Icon, title, text, action, searching }: { icon: typeof Users; title: string; text: string; action: React.ReactNode; searching: boolean }) {
  if (searching) return <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">Nobody matches your search.</p>;
  return (
    <div className="rounded-xl border border-dashed border-border p-8 text-center">
      <Icon className="mx-auto mb-2 size-8 text-muted-foreground/50" />
      <p className="text-[13px] font-medium">{title}</p>
      <p className="mx-auto mb-3 mt-0.5 max-w-sm text-xs text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}
