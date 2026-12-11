'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Camera, Copy, Loader2, MailWarning, RefreshCw, Save, UserRound } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/components/healthcare/api';
import { FEATURE_INFO, FEATURE_REQUIRES, JOB_INFO, STAFF_FEATURES, STAFF_JOBS, type StaffFeature, type StaffJob } from '@/lib/auth/staff-access';
import { cn } from '@/lib/utils';
import { PasswordInput } from './password-input';
import type { StaffMember } from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fieldCls = 'h-8 text-[13px] md:text-[13px]';
const labelCls = 'text-[11px] font-medium text-muted-foreground';

/** A readable password: no look-alike characters, always letters and digits. */
function newPassword(length = 12): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const pick = (set: string) => set[crypto.getRandomValues(new Uint32Array(1))[0] % set.length];
  const body = Array.from({ length: length - 2 }, () => pick(letters + digits)).join('');
  return `${pick(letters)}${body}${pick(digits)}`;
}

interface Saved {
  emailed: boolean;
  email: string;
  name: string;
  temporaryPassword?: string;
}

/** Add or edit a staff member: details, sign-in, and exactly what they may use. */
export function StaffFormDialog({ staff, onClose, onSaved }: { staff: StaffMember | null; onClose: () => void; onSaved: () => void }) {
  const editing = Boolean(staff);
  const [job, setJob] = useState<StaffJob>(staff?.staffRole ?? 'reception');
  const [name, setName] = useState(staff?.name ?? '');
  const [email, setEmail] = useState(staff?.email ?? '');
  const [phone, setPhone] = useState(staff?.phone ?? '');
  const [employeeCode, setEmployeeCode] = useState(staff?.employeeCode ?? '');
  const [shift, setShift] = useState(staff?.shift ?? '');
  const [photoUrl, setPhotoUrl] = useState(staff?.photoUrl ?? '');
  const [password, setPassword] = useState('');
  const [features, setFeatures] = useState<Set<StaffFeature>>(new Set(staff?.features ?? JOB_INFO.reception.defaults));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const clear = (key: string) => setErrors((e) => (e[key] ? { ...e, [key]: '' } : e));

  const chooseJob = (next: StaffJob) => {
    setJob(next);
    // A new person starts from the role's usual access; an existing one keeps theirs.
    if (!editing) setFeatures(new Set(JOB_INFO[next].defaults));
  };

  const toggle = (f: StaffFeature) => {
    clear('features');
    setFeatures((cur) => {
      const next = new Set(cur);
      if (next.has(f)) {
        next.delete(f);
        // Whatever needs it goes too.
        for (const other of STAFF_FEATURES) if (FEATURE_REQUIRES[other]?.includes(f)) next.delete(other);
      } else {
        next.add(f);
        for (const r of FEATURE_REQUIRES[f] ?? []) next.add(r);
      }
      return next;
    });
  };

  const upload = async (file: File) => {
    if (!file.type.startsWith('image/')) return toast.error('Choose an image file.');
    if (file.size > 5 * 1024 * 1024) return toast.error('Photo must be under 5 MB.');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/avatar/upload', { method: 'POST', body: fd, credentials: 'include' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error || 'Upload failed');
      setPhotoUrl(body.url);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (name.trim().length < 2) found.name = 'Enter the full name.';
    if (!EMAIL_RE.test(email.trim())) found.email = 'Enter a valid email address.';
    if (phone.trim() && phone.replace(/\D/g, '').length < 7) found.phone = 'Enter a valid phone number.';
    if (!editing && !password) found.password = 'Set a password for this login.';
    if (password && password.length < 8) found.password = 'Password must be at least 8 characters.';
    if (!features.size) found.features = 'Choose at least one feature.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const json = {
        fullName: name.trim(),
        staffRole: job,
        email: email.trim(),
        phone: phone.trim(),
        photoUrl,
        employeeCode: employeeCode.trim(),
        shift: shift.trim(),
        features: [...features],
        ...(password ? { password } : {}),
      };
      if (staff) {
        await api(`/api/healthcare/staff/${staff.id}`, { method: 'PATCH', json });
        toast.success(`${name.trim()} updated.${password ? ' They need to sign in again with the new password.' : ''}`);
        onSaved();
        onClose();
      } else {
        const res = await api<{ emailed: boolean; temporaryPassword?: string }>('/api/healthcare/staff', { method: 'POST', json });
        onSaved();
        if (res.emailed) {
          toast.success(`${name.trim()} added. Login details were emailed to ${email.trim()}.`);
          onClose();
        } else {
          // Shown once: the only copy of the password.
          setSaved({ emailed: false, email: email.trim(), name: name.trim(), temporaryPassword: res.temporaryPassword });
        }
      }
    } catch (err) {
      const message = (err as Error).message;
      if (/email/i.test(message)) setErrors({ email: message });
      else toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error('Could not copy. Select the text instead.');
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle>{staff ? `Edit ${staff.name}` : 'Add staff member'}</DialogTitle>
          <DialogDescription className="text-xs">{staff ? 'Change their details, sign-in or what they can use.' : 'They sign in on the normal login page and see only what you choose here.'}</DialogDescription>
        </DialogHeader>

        {saved ? (
          <div className="space-y-4 p-5">
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-[13px]">
              <MailWarning className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p><b>{saved.name} was added</b>, but the login email could not be sent. Share these details privately. The password is shown only once.</p>
            </div>
            <dl className="space-y-2 rounded-lg border border-border/70 p-3 text-[13px]">
              <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="truncate font-mono text-[12px]">{saved.email}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Password</dt><dd className="font-mono text-[12px]">{saved.temporaryPassword}</dd></div>
            </dl>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => void copy(`Email: ${saved.email}\nPassword: ${saved.temporaryPassword ?? ''}`, 'Login details copied.')}><Copy className="size-3.5" /> Copy details</Button>
              <Button size="sm" onClick={onClose}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={save} className="flex min-h-0 flex-1 flex-col" noValidate>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Role */}
              <fieldset className="space-y-1.5">
                <legend className={labelCls}>Role</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {STAFF_JOBS.map((j) => (
                    <button
                      key={j}
                      type="button"
                      aria-pressed={job === j}
                      onClick={() => chooseJob(j)}
                      className={cn('rounded-lg border p-3 text-left transition-colors', job === j ? 'border-primary/60 bg-primary/5' : 'border-border hover:bg-muted/50')}
                    >
                      <span className="block text-[13px] font-semibold">{JOB_INFO[j].label}</span>
                      <span className="block text-[11px] text-muted-foreground">{JOB_INFO[j].description}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              {/* Details */}
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => fileRef.current?.click()} className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-muted-foreground hover:border-primary" aria-label="Upload photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photoUrl ? <img src={photoUrl} alt="" className="size-full object-cover" /> : <UserRound className="size-6" />}
                  <span className="absolute inset-x-0 bottom-0 flex justify-center bg-black/50 py-0.5 text-white">{uploading ? <Loader2 className="size-3 animate-spin" /> : <Camera className="size-3" />}</span>
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ''; }} />
                <Field id="staff-name" label="Full name *" error={errors.name} className="flex-1">
                  <Input id="staff-name" value={name} maxLength={120} autoFocus={!editing} placeholder="Asha Kulkarni" aria-invalid={Boolean(errors.name) || undefined} className={fieldCls} onChange={(e) => { setName(e.target.value); clear('name'); }} />
                </Field>
                {photoUrl && <Button type="button" size="sm" variant="ghost" className="h-7 self-end text-xs text-destructive hover:text-destructive" onClick={() => setPhotoUrl('')}>Remove photo</Button>}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field id="staff-phone" label="Mobile" error={errors.phone}>
                  <Input id="staff-phone" value={phone} inputMode="tel" maxLength={32} placeholder="+91 98765 43210" className={fieldCls} onChange={(e) => { setPhone(e.target.value); clear('phone'); }} />
                </Field>
                <Field id="staff-code" label="Employee ID">
                  <Input id="staff-code" value={employeeCode} maxLength={40} placeholder="EMP-012" className={fieldCls} onChange={(e) => setEmployeeCode(e.target.value)} />
                </Field>
                <Field id="staff-shift" label="Shift">
                  <Input id="staff-shift" value={shift} maxLength={120} placeholder="9 AM – 5 PM" className={fieldCls} onChange={(e) => setShift(e.target.value)} />
                </Field>
              </div>

              {/* Sign-in */}
              <fieldset className="space-y-3 rounded-lg border border-border/70 p-3.5">
                <legend className="px-1 text-[12px] font-semibold">Sign-in</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field id="staff-email" label="Login email *" error={errors.email}>
                    <Input id="staff-email" type="email" value={email} maxLength={191} autoComplete="off" placeholder="asha@clinic.com" aria-invalid={Boolean(errors.email) || undefined} className={fieldCls} onChange={(e) => { setEmail(e.target.value); clear('email'); }} />
                  </Field>
                  <Field id="staff-password" label={editing ? 'New password (leave blank to keep)' : 'Password *'} error={errors.password}>
                    <div className="flex gap-1.5">
                      <div className="min-w-0 flex-1">
                        <PasswordInput id="staff-password" value={password} onChange={(v) => { setPassword(v); clear('password'); }} placeholder="Min 8 characters" invalid={Boolean(errors.password)} />
                      </div>
                      <Button type="button" size="icon-sm" variant="outline" title="Generate a password and copy it" aria-label="Generate a password and copy it" onClick={() => { const p = newPassword(); setPassword(p); clear('password'); void copy(p, 'Password generated and copied.'); }}><RefreshCw className="size-3.5" /></Button>
                    </div>
                  </Field>
                </div>
                <p className="text-[11px] text-muted-foreground">{editing ? 'Changing the email or password signs them out everywhere.' : 'Their login details are emailed to them.'}</p>
              </fieldset>

              {/* Access */}
              <fieldset className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <legend className={labelCls}>What they can use</legend>
                  <button type="button" className="text-[11px] font-medium text-primary hover:underline" onClick={() => { setFeatures(new Set(JOB_INFO[job].defaults)); clear('features'); }}>Use {JOB_INFO[job].label} defaults</button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {STAFF_FEATURES.map((f) => (
                    <label key={f} className={cn('flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors', features.has(f) ? 'border-primary/50 bg-primary/5' : 'border-border/70 hover:bg-muted/50')}>
                      <input type="checkbox" className="rx-check mt-0.5 size-4 shrink-0" checked={features.has(f)} onChange={() => toggle(f)} />
                      <span className="min-w-0">
                        <span className="block text-[12px] font-medium">{FEATURE_INFO[f].label}</span>
                        <span className="block text-[11px] leading-snug text-muted-foreground">{FEATURE_INFO[f].description}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {errors.features && <p role="alert" className="text-[11px] text-destructive">{errors.features}</p>}
                <p className="text-[11px] text-muted-foreground">Staff never see medical notes, campaigns, settings, billing or other logins.</p>
              </fieldset>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3">
              <Button type="button" size="sm" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
              <Button type="submit" size="sm" className="gap-1.5" disabled={saving || uploading}>
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {editing ? 'Save changes' : 'Add staff member'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, error, className, children }: { id: string; label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('min-w-0 space-y-1', className)}>
      <label htmlFor={id} className={labelCls}>{label}</label>
      {children}
      {error && <p role="alert" className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
