'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { api } from '@/components/healthcare/api';
import { useAuth } from '@/hooks/use-auth';
import { FEATURE_INFO, jobLabel } from '@/lib/auth/staff-access';
import { PasswordInput } from './password-input';

const labelCls = 'text-[11px] font-medium text-muted-foreground';

function passwordHint(next: string, current: string): string | null {
  if (!next) return null;
  if (next.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) return 'Use both letters and numbers.';
  if (current && next === current) return 'Choose a password different from the current one.';
  return null;
}

/** Settings → Account for a clinic staff login: what they can use, and their password. */
export function StaffAccountSettings() {
  const { user, staff } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hint = passwordHint(next, current);
  const mismatch = confirm.length > 0 && next !== confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hint || mismatch) return;
    setError(null);
    setSaving(true);
    try {
      await api('/api/healthcare/me/staff/password', { method: 'PATCH', json: { currentPassword: current, newPassword: next } });
      toast.success('Password changed. Your clinic admin has been notified.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <section className="rounded-xl border border-border/70 bg-card p-4">
        <div className="mb-3 flex items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Mail className="size-4" /></span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">Your account</h2>
            <p className="truncate text-xs text-muted-foreground">You sign in as {user?.email ?? '…'}. Ask your clinic admin to change it.</p>
          </div>
        </div>
        {staff && (
          <div className="space-y-2">
            <p className="text-[12px]"><span className="text-muted-foreground">Role:</span> <span className="font-medium">{jobLabel(staff.role)}</span></p>
            <p className={labelCls}>What you can use</p>
            <ul className="space-y-1.5">
              {staff.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[12px]">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span><span className="font-medium">{FEATURE_INFO[f].label}</span> <span className="text-muted-foreground">· {FEATURE_INFO[f].description}</span></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border/70 bg-card p-4">
        <div className="mb-3 flex items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><KeyRound className="size-4" /></span>
          <div>
            <h2 className="text-sm font-semibold">Password</h2>
            <p className="text-xs text-muted-foreground">At least 8 characters, with letters and numbers. Changing it signs you out on your other devices.</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1" htmlFor="staff-current-password">
            <span className={labelCls}>Current password</span>
            <PasswordInput id="staff-current-password" value={current} onChange={setCurrent} autoComplete="current-password" disabled={saving} />
          </label>
          <label className="block space-y-1" htmlFor="staff-new-password">
            <span className={labelCls}>New password</span>
            <PasswordInput id="staff-new-password" value={next} onChange={setNext} autoComplete="new-password" disabled={saving} />
            {hint && <span className="block text-[11px] text-amber-600 dark:text-amber-400">{hint}</span>}
          </label>
          <label className="block space-y-1" htmlFor="staff-confirm-password">
            <span className={labelCls}>Confirm new password</span>
            <PasswordInput id="staff-confirm-password" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={saving} />
            {mismatch && <span className="block text-[11px] text-destructive">Passwords do not match.</span>}
          </label>
          {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
          <Button type="submit" size="sm" disabled={saving || !current || !next || Boolean(hint) || mismatch || !confirm} className="gap-1.5">
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />} Change password
          </Button>
        </form>
      </section>
    </div>
  );
}
