'use client';

import { CalendarOff, KeyRound, Mail, MoreHorizontal, Pencil, Phone, Power, ShieldAlert, Trash2, UserRound } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { FEATURE_INFO } from '@/lib/auth/staff-access';
import { cn } from '@/lib/utils';
import { ago, drName, fmtRange, plural, type DoctorCardData, type StaffMember } from './types';

export function Photo({ url, name, className }: { url: string | null; name: string; className?: string }) {
  return (
    <span className={cn('flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt={name} className="size-full object-cover" /> : <UserRound className="size-5" />}
    </span>
  );
}

export function Chip({ tone, children, title }: { tone: 'green' | 'red' | 'amber' | 'grey' | 'blue'; children: React.ReactNode; title?: string }) {
  const cls = {
    green: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    red: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    blue: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
    grey: 'bg-muted text-muted-foreground',
  }[tone];
  return <span title={title} className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium', cls)}>{children}</span>;
}

function ContactLine({ icon: Icon, children, muted }: { icon: typeof Mail; children: React.ReactNode; muted?: boolean }) {
  return (
    <p className={cn('flex min-w-0 items-center gap-1.5 text-[11px]', muted ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
      <Icon className="size-3 shrink-0" />
      <span className="truncate">{children}</span>
    </p>
  );
}

export function DoctorCard({
  d,
  canLeave,
  onView,
  onEdit,
  onLeave,
  onLogin,
  onDelete,
}: {
  d: DoctorCardData;
  canLeave: boolean;
  onView: () => void;
  onEdit: () => void;
  onLeave: () => void;
  onLogin: () => void;
  onDelete: () => void;
}) {
  const name = drName(d.name);
  return (
    <article className={cn('flex flex-col rounded-xl border bg-card p-3.5 transition-colors', d.status === 'on_leave' ? 'border-rose-500/40' : 'border-border/70 hover:border-primary/30')}>
      <div className="flex items-start gap-3">
        <Photo url={d.photoUrl} name={name} />
        <button type="button" onClick={onView} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[13px] font-semibold hover:text-primary">{name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{[d.specialization, d.qualification].filter(Boolean).join(' · ') || 'No details yet'}</span>
          <span className="mt-1 flex flex-wrap gap-1">
            {d.status === 'on_leave' ? <Chip tone="red">On leave today</Chip> : d.status === 'available' ? <Chip tone="green">Available today</Chip> : <Chip tone="grey">Off today</Chip>}
            {d.departments.map((x) => <Chip key={x.id} tone="blue">{x.name}</Chip>)}
          </span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={`Actions for ${name}`} />}>
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onView}><UserRound className="size-4" /> View profile</DropdownMenuItem>
            <DropdownMenuItem onClick={onEdit}><Pencil className="size-4" /> Edit profile</DropdownMenuItem>
            <DropdownMenuItem onClick={onLogin}><KeyRound className="size-4" /> Login access</DropdownMenuItem>
            <DropdownMenuItem onClick={onLeave} disabled={!canLeave}><CalendarOff className="size-4" /> Leaves</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}><Trash2 className="size-4" /> Delete doctor</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2.5 space-y-1">
        {d.login ? <ContactLine icon={Mail}>{d.login.email} · {ago(d.login.lastActiveAt)}</ContactLine> : <ContactLine icon={ShieldAlert} muted>No login yet</ContactLine>}
        {d.phone && <ContactLine icon={Phone}>{d.phone}</ContactLine>}
      </div>

      {(d.currentLeave || d.nextLeave) && (
        <button type="button" onClick={onLeave} className="mt-2.5 flex w-full items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 px-2.5 py-1.5 text-left text-[11px] transition-colors hover:bg-rose-500/10">
          <CalendarOff className="size-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
          <span className="min-w-0 truncate">
            <span className="font-medium text-rose-700 dark:text-rose-400">{d.currentLeave ? 'On leave' : 'Leave coming up'}</span>{' '}
            <span className="text-muted-foreground">{fmtRange((d.currentLeave ?? d.nextLeave)!.startDate, (d.currentLeave ?? d.nextLeave)!.endDate)}</span>
          </span>
        </button>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <p className="min-w-0 truncate text-[11px] text-muted-foreground">
          <span className="font-semibold tabular-nums text-foreground">{d.todayCount}</span> today · <span className="font-semibold tabular-nums text-foreground">{d.upcomingCount}</span> upcoming
        </p>
        <div className="flex shrink-0 gap-1.5">
          <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" onClick={onLeave} disabled={!canLeave}><CalendarOff className="size-3" /> Leave</Button>
          <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" onClick={onEdit}><Pencil className="size-3" /> Edit</Button>
        </div>
      </div>
    </article>
  );
}

export function StaffCard({ s, onEdit, onToggle, onDelete }: { s: StaffMember; onEdit: () => void; onToggle: () => void; onDelete: () => void }) {
  return (
    <article className={cn('flex flex-col rounded-xl border border-border/70 bg-card p-3.5 transition-colors hover:border-primary/30', !s.isActive && 'opacity-75')}>
      <div className="flex items-start gap-3">
        <Photo url={s.photoUrl} name={s.name} />
        <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[13px] font-semibold hover:text-primary">{s.name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{[s.employeeCode, s.shift].filter(Boolean).join(' · ') || s.roleLabel}</span>
          <span className="mt-1 flex flex-wrap gap-1">
            <Chip tone={s.staffRole === 'billing' ? 'amber' : 'blue'}>{s.roleLabel}</Chip>
            {!s.hasLogin ? <Chip tone="red">No login</Chip> : s.isActive ? <Chip tone="green">Active</Chip> : <Chip tone="red">Suspended</Chip>}
          </span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={`Actions for ${s.name}`} />}>
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onEdit}><Pencil className="size-4" /> Edit &amp; access</DropdownMenuItem>
            <DropdownMenuItem onClick={onToggle} disabled={!s.hasLogin}><Power className="size-4" /> {s.isActive ? 'Suspend login' : 'Reactivate login'}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}><Trash2 className="size-4" /> Delete staff</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2.5 space-y-1">
        <ContactLine icon={Mail}>{s.email} · {ago(s.lastActiveAt)}</ContactLine>
        {s.phone && <ContactLine icon={Phone}>{s.phone}</ContactLine>}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <p className="min-w-0 truncate text-[11px] text-muted-foreground" title={s.features.map((f) => FEATURE_INFO[f].label).join(', ')}>
          {plural(s.features.length, 'feature')}: {s.features.map((f) => FEATURE_INFO[f].label).join(', ') || 'none'}
        </p>
        <Button size="sm" variant="outline" className="h-7 shrink-0 gap-1 px-2 text-xs" onClick={onEdit}><Pencil className="size-3" /> Edit</Button>
      </div>
    </article>
  );
}
