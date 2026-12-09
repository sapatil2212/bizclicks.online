'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Copy, Eye, EyeOff, KeyRound, Loader2, MailCheck, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';

import { OtpInput } from '@/components/auth/otp-input';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { api } from './api';

interface LoginStatus { available: boolean; login: { email: string; createdAt: string } | null }
interface Created { email: string; emailed: boolean; temporaryPassword?: string }
interface OtpSentReset { sentTo: string; expiresAt: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fieldCls = 'h-8 text-[13px] md:text-[13px]';
const labelCls = 'text-[11px] font-medium text-muted-foreground';

function maskEmail(email: string): string {
  const atIdx = email.indexOf('@');
  if (atIdx < 1) return email;
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  const dotIdx = domain.lastIndexOf('.');
  const tld = dotIdx >= 0 ? domain.slice(dotIdx + 1) : domain;
  const domainFirst = domain.charAt(0);
  return `${local.charAt(0)}***@${domainFirst}***.${tld}`;
}

export function DoctorLoginAccess({ doctorId, doctorName, defaultEmail }: { doctorId: string | null; doctorName: string; defaultEmail: string; defaultPhone: string }) {
  const [status, setStatus] = useState<LoginStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create-flow state
  const [useDifferentEmail, setUseDifferentEmail] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createBusy, setCreateBusy] = useState(false);

  // Active-panel state
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);

  // Edit credentials state
  const [showEditCreds, setShowEditCreds] = useState(false);
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editConfirmPassword, setEditConfirmPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showEditConfirmPassword, setShowEditConfirmPassword] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);

  // Reset-password state
  const [showReset, setShowReset] = useState(false);
  const [resetStep, setResetStep] = useState<'send' | 'verify'>('send');
  const [resetSent, setResetSent] = useState<OtpSentReset | null>(null);
  const [resetCode, setResetCode] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  const load = useCallback(async () => {
    if (!doctorId) return;
    try {
      setStatus(await api<LoginStatus>(`/api/healthcare/doctors/${doctorId}/login`));
      setLoadError(null);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, [doctorId]);

  const cancelEditCreds = () => {
    setShowEditCreds(false);
    setEditEmail('');
    setEditPassword('');
    setEditConfirmPassword('');
    setShowEditPassword(false);
    setShowEditConfirmPassword(false);
    setEditError(null);
  };

  const handleEditCreds = async () => {
    setEditError(null);
    if (!editEmail.trim() && !editPassword) {
      setEditError('Enter a new email, a new password, or both.');
      return;
    }
    if (editEmail.trim() && !EMAIL_RE.test(editEmail.trim())) {
      setEditError('Enter a valid email address.');
      return;
    }
    if (editPassword && editPassword.length < 8) {
      setEditError('Password must be at least 8 characters.');
      return;
    }
    if (editPassword && editPassword !== editConfirmPassword) {
      setEditError('Passwords do not match.');
      return;
    }
    setEditBusy(true);
    try {
      await api(`/api/healthcare/doctors/${doctorId}/login/direct`, {
        method: 'PATCH',
        json: {
          ...(editEmail.trim() ? { email: editEmail.trim() } : {}),
          ...(editPassword ? { password: editPassword } : {}),
        },
      });
      toast.success('Credentials updated.');
      setShowEditCreds(false);
      cancelEditCreds();
      await load();
    } catch (err) {
      setEditError((err as Error).message);
    } finally {
      setEditBusy(false);
    }
  };

  useEffect(() => {
    void load();
  }, [load]);

  if (!doctorId) {
    return (
      <Notice icon={KeyRound} title="Save the doctor first">
        Save this doctor first, then open <b>Edit → Login access</b> to create credentials.
      </Notice>
    );
  }
  if (loadError) {
    return (
      <Notice icon={ShieldAlert} tone="warn" title="Could not load login access">
        {loadError}{' '}
        <button type="button" className="font-medium text-primary hover:underline" onClick={() => void load()}>Retry</button>
      </Notice>
    );
  }
  if (!status) return <div className="h-40 animate-pulse rounded-lg bg-muted/60" />;
  if (!status.available) {
    return (
      <Notice icon={ShieldAlert} tone="warn" title="Doctor logins are not switched on yet">
        This needs a one-time database update. Ask your developer to apply the latest migration, then come back here.
      </Notice>
    );
  }

  // ── Create form (no login yet) ───────────────────────────────────────────

  if (!status.login) {
    const effectiveEmail = useDifferentEmail ? loginEmail.trim() : defaultEmail;

    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      setCreateError(null);
      if (!EMAIL_RE.test(effectiveEmail)) {
        setCreateError('Enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setCreateError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setCreateError('Passwords do not match.');
        return;
      }
      setCreateBusy(true);
      try {
        const r = await api<Created>(`/api/healthcare/doctors/${doctorId}/login/direct`, {
          method: 'POST',
          json: { email: effectiveEmail, password },
        });
        setCreated(r);
        toast.success(r.emailed ? `Login created. Credentials emailed to ${r.email}.` : 'Login created. The email could not be sent; share the password below.');
        await load();
      } catch (err) {
        setCreateError((err as Error).message);
      } finally {
        setCreateBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        <div>
          <p className="text-[13px] font-semibold">Create login credentials</p>
          <p className="text-[11px] text-muted-foreground">Create the doctor&apos;s login credentials.</p>
        </div>

        <form className="space-y-3" onSubmit={handleCreate}>
          {/* Email row */}
          <div className="space-y-1">
            <span className={labelCls}>Login email</span>
            {useDifferentEmail ? (
              <Input
                type="email"
                maxLength={191}
                value={loginEmail}
                placeholder="doctor@clinic.com"
                className={fieldCls}
                disabled={createBusy}
                onChange={(e) => { setLoginEmail(e.target.value); setCreateError(null); }}
              />
            ) : (
              <div className="flex h-8 items-center rounded-md border border-input bg-muted/50 px-3 text-[13px] text-muted-foreground">
                {defaultEmail || <span className="italic">No email set</span>}
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground select-none">
              <input
                type="checkbox"
                checked={useDifferentEmail}
                className="accent-primary"
                onChange={(e) => { setUseDifferentEmail(e.target.checked); setLoginEmail(''); setCreateError(null); }}
              />
              Use a different email for login
            </label>
          </div>

          {/* Password fields — side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className={labelCls}>Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  maxLength={128}
                  value={password}
                  placeholder="Min 8 characters"
                  className={`${fieldCls} w-full rounded-lg border border-input bg-transparent px-2.5 pr-8 py-1 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 md:text-[13px]`}
                  disabled={createBusy}
                  onChange={(e) => { setPassword(e.target.value); setCreateError(null); }}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className={labelCls}>Confirm password</span>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  maxLength={128}
                  value={confirmPassword}
                  placeholder="Re-enter password"
                  className={`${fieldCls} w-full rounded-lg border border-input bg-transparent px-2.5 pr-8 py-1 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 md:text-[13px]`}
                  disabled={createBusy}
                  onChange={(e) => { setConfirmPassword(e.target.value); setCreateError(null); }}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {createError && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">
              {createError}
            </p>
          )}

          <Button size="sm" type="submit" className="gap-1.5" disabled={createBusy}>
            {createBusy ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />}
            Create login
          </Button>
        </form>
      </div>
    );
  }

  // ── Active panel ─────────────────────────────────────────────────────────

  const handleRemove = async () => {
    setRemoveBusy(true);
    try {
      await api(`/api/healthcare/doctors/${doctorId}/login`, { method: 'DELETE' });
      toast.success('Login removed. The doctor has been signed out.');
      setCreated(null);
      setShowReset(false);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRemoveBusy(false);
    }
  };

  // Reset step A: send OTP
  const handleSendResetOtp = async () => {
    setResetError(null);
    setResetBusy(true);
    try {
      const r = await api<OtpSentReset>(`/api/healthcare/doctors/${doctorId}/login/reset`, { method: 'POST', json: {} });
      setResetSent(r);
      setResetStep('verify');
      setResetCode('');
    } catch (err) {
      setResetError((err as Error).message);
    } finally {
      setResetBusy(false);
    }
  };

  // Reset step B: verify OTP + set new password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    if (!/^\d{6}$/.test(resetCode)) {
      setResetError('Enter the 6-digit code.');
      return;
    }
    if (resetPassword.length < 8) {
      setResetError('Password must be at least 8 characters.');
      return;
    }
    if (resetPassword !== resetConfirm) {
      setResetError('Passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      await api(`/api/healthcare/doctors/${doctorId}/login/reset`, {
        method: 'PATCH',
        json: { code: resetCode, newPassword: resetPassword },
      });
      toast.success('Password reset. The doctor has been signed out of all devices.');
      setShowReset(false);
      setResetStep('send');
      setResetSent(null);
      setResetCode('');
      setResetPassword('');
      setResetConfirm('');
    } catch (err) {
      setResetError((err as Error).message);
    } finally {
      setResetBusy(false);
    }
  };

  const cancelReset = () => {
    setShowReset(false);
    setResetStep('send');
    setResetSent(null);
    setResetCode('');
    setResetPassword('');
    setResetConfirm('');
    setResetError(null);
  };

  return (
    <div className="space-y-3">
      {created && <CreatedPanel created={created} />}

      {/* Login active row */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold">Login active</p>
          <p className="truncate text-[12px] text-muted-foreground">
            {status.login.email} · created {new Date(status.login.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-xs"
            onClick={() => setShowReset((v) => !v)}
          >
            <KeyRound className="size-3.5" /> Reset password
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-xs"
            onClick={() => setShowEditCreds((v) => !v)}
          >
            <KeyRound className="size-3.5" /> Edit credentials
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1 text-xs text-destructive hover:text-destructive"
            disabled={removeBusy}
            onClick={() => setConfirmRemove(true)}
          >
            {removeBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Remove login
          </Button>
        </div>
      </div>

      {/* Reset password inline panel */}
      {showReset && (
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-3">
          {resetStep === 'send' ? (
            <>
              <p className="text-[13px] font-medium">Reset password</p>
              <p className="text-[12px] text-muted-foreground">
                An OTP will be sent to <b>{maskEmail(status.login.email)}</b>.
              </p>
              {resetError && (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{resetError}</p>
              )}
              <div className="flex items-center gap-2">
                <Button size="sm" className="gap-1.5" disabled={resetBusy} onClick={handleSendResetOtp}>
                  {resetBusy ? <Loader2 className="size-3.5 animate-spin" /> : <MailCheck className="size-3.5" />} Send OTP to email
                </Button>
                <button type="button" className="text-[12px] font-medium text-primary hover:underline" onClick={cancelReset}>Cancel</button>
              </div>
            </>
          ) : (
            <form className="space-y-3" onSubmit={handleResetPassword}>
              <p className="text-[13px] font-medium">Enter the OTP sent to <b>{resetSent?.sentTo}</b></p>
              <div className="space-y-1">
                <span className={labelCls}>6-digit code</span>
                <OtpInput
                  value={resetCode}
                  onChange={(v) => { setResetCode(v.replace(/\D/g, '')); setResetError(null); }}
                  disabled={resetBusy}
                  autoFocus
                />
              </div>
              <label className="block min-w-0 space-y-1">
                <span className={labelCls}>New password</span>
                <Input
                  type="password"
                  minLength={8}
                  maxLength={128}
                  value={resetPassword}
                  placeholder="Password (min 8 characters)"
                  className={fieldCls}
                  disabled={resetBusy}
                  onChange={(e) => { setResetPassword(e.target.value); setResetError(null); }}
                />
              </label>
              <label className="block min-w-0 space-y-1">
                <span className={labelCls}>Confirm new password</span>
                <Input
                  type="password"
                  maxLength={128}
                  value={resetConfirm}
                  placeholder="Re-enter password"
                  className={fieldCls}
                  disabled={resetBusy}
                  onChange={(e) => { setResetConfirm(e.target.value); setResetError(null); }}
                />
              </label>
              {resetError && (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{resetError}</p>
              )}
              <div className="flex items-center gap-2">
                <Button size="sm" type="submit" className="gap-1.5" disabled={resetBusy || resetCode.length !== 6}>
                  {resetBusy ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />} Reset password
                </Button>
                <button type="button" className="text-[12px] font-medium text-primary hover:underline" onClick={cancelReset}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Edit credentials inline panel */}
      {showEditCreds && (
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-3">
          <p className="text-[13px] font-medium">Edit credentials</p>
          <div className="space-y-1">
            <span className={labelCls}>Current email (read-only)</span>
            <div className="flex h-8 items-center rounded-md border border-input bg-muted/50 px-3 text-[13px] text-muted-foreground">
              {status.login.email}
            </div>
          </div>
          <label className="block min-w-0 space-y-1">
            <span className={labelCls}>New email (optional)</span>
            <Input type="email" maxLength={191} value={editEmail} placeholder="Leave blank to keep current" className={fieldCls} disabled={editBusy} onChange={(e) => { setEditEmail(e.target.value); setEditError(null); }} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className={labelCls}>New password (optional, min 8)</span>
              <div className="relative">
                <input
                  type={showEditPassword ? 'text' : 'password'}
                  minLength={8}
                  maxLength={128}
                  value={editPassword}
                  placeholder="Leave blank to keep"
                  className={`${fieldCls} w-full rounded-lg border border-input bg-transparent px-2.5 pr-8 py-1 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 md:text-[13px]`}
                  disabled={editBusy}
                  onChange={(e) => { setEditPassword(e.target.value); setEditError(null); }}
                />
                <button type="button" tabIndex={-1} onClick={() => setShowEditPassword((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" aria-label={showEditPassword ? 'Hide password' : 'Show password'}>
                  {showEditPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <span className={labelCls}>Confirm new password</span>
              <div className="relative">
                <input
                  type={showEditConfirmPassword ? 'text' : 'password'}
                  maxLength={128}
                  value={editConfirmPassword}
                  placeholder="Re-enter new password"
                  className={`${fieldCls} w-full rounded-lg border border-input bg-transparent px-2.5 pr-8 py-1 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 md:text-[13px]`}
                  disabled={editBusy}
                  onChange={(e) => { setEditConfirmPassword(e.target.value); setEditError(null); }}
                />
                <button type="button" tabIndex={-1} onClick={() => setShowEditConfirmPassword((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" aria-label={showEditConfirmPassword ? 'Hide password' : 'Show password'}>
                  {showEditConfirmPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </div>
          </div>
          {editError && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-[12px] text-destructive">{editError}</p>
          )}
          <div className="flex items-center gap-2">
            <Button size="sm" className="gap-1.5" disabled={editBusy} onClick={() => void handleEditCreds()}>
              {editBusy ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />} Save changes
            </Button>
            <button type="button" className="text-[12px] font-medium text-primary hover:underline" onClick={cancelEditCreds}>Cancel</button>
          </div>
        </div>
      )}

      <ul className="space-y-1 text-[12px] text-muted-foreground">
        <li>• The doctor signs in on the normal login page and sees only their own appointments, consultations, live queue and patients.</li>
        <li>• They can add their own prescription signature and change their email and password. You are notified of every password change.</li>
      </ul>

      <ConfirmationDialog
        isOpen={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={`Remove ${doctorName}'s login?`}
        description="Their account is deleted and every device they are signed in on is signed out at once."
        notes={['Their appointments, consultations and prescriptions are kept.', 'You can create a new login later.']}
        confirmText="Remove login"
        variant="destructive"
        onConfirm={async () => { setConfirmRemove(false); await handleRemove(); }}
      />
    </div>
  );
}

function CreatedPanel({ created }: { created: Created }) {
  if (created.emailed) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-[12px]">
        <MailCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>Login details were emailed to <b>{created.email}</b>. The doctor should change the temporary password after signing in.</p>
      </div>
    );
  }
  return (
    <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-[12px]">
      <p className="font-medium text-amber-800 dark:text-amber-300">The credentials email could not be sent. Share these details with the doctor privately; they are shown only once.</p>
      <div className="flex flex-wrap items-center gap-2 font-mono text-[12px]">
        <span>{created.email}</span>
        <span className="rounded bg-background px-1.5 py-0.5">{created.temporaryPassword}</span>
        <Button size="sm" variant="outline" className="h-6 gap-1 px-2 text-[11px]" onClick={() => { void navigator.clipboard.writeText(created.temporaryPassword ?? ''); toast.success('Password copied.'); }}><Copy className="size-3" /> Copy</Button>
      </div>
    </div>
  );
}

function Notice({ icon: Icon, title, children, tone = 'info' }: { icon: typeof KeyRound; title: string; children: React.ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border p-3', tone === 'warn' ? 'border-amber-500/40 bg-amber-500/10' : 'border-dashed border-border')}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', tone === 'warn' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')} />
      <div className="min-w-0">
        <p className="text-[13px] font-medium">{title}</p>
        <p className="text-[12px] text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
