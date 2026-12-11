/**
 * Clinic staff accounts (reception / front desk, billing counter), created
 * and managed by the clinic admin on the Staff & Doctors page.
 *
 * Each person is a ClinicStaff row plus a User with role "clinic_staff" in
 * the clinic's tenant. They sign in on the normal /login page and reach only
 * the features listed on their row (src/lib/auth/staff-access.ts).
 *
 *   suspend   the account stays, every session ends, sign-in is refused
 *   remove    the account is deleted; patients they registered are handed to
 *             the clinic owner (user-handover.ts)
 */

import { z } from 'zod';

import { hashPassword, verifyPassword } from '@/lib/auth';
import { revokeUserSessions } from '@/lib/auth-sessions';
import { jobLabel, normalizeFeatures, STAFF_FEATURES, STAFF_JOBS, STAFF_ROLE } from '@/lib/auth/staff-access';
import { sendSystemEmail } from '@/lib/email/smtp';
import { emailButton, emailDetails, emailHeading, emailLayout, emailNote, emailSubtitle } from '@/lib/email/template';

import { ConflictError, ForbiddenError, getLogger, NotFoundError, systemDb, ValidationError, type AuthContext, type TenantDb } from '../kernel';
import { publicSiteUrl } from '../site-origin';
import { normalizeEmail } from './doctor-login-otp';
import { assertCanManageDoctorLogins } from './doctor-login.service';
import { passwordProblem } from './doctor-self.service';
import { notifyAdmins } from './tenant-notifications';
import { deleteMemberAccount } from './user-handover';

const log = getLogger('clinic-staff');

/** Same people who manage doctor logins: the clinic admin only. */
const assertAdmin = assertCanManageDoctorLogins;

// ── input ────────────────────────────────────────────────────────────

const phone = z
  .string()
  .trim()
  .max(32)
  .refine((v) => v === '' || v.replace(/\D/g, '').length >= 7, 'Enter a valid phone number.');
const photoUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^(https?:\/\/|\/)/.test(v), 'Enter a valid image address.');
const password = z.string().min(8, 'Password must be at least 8 characters.').max(128);
const email = z.string().trim().email('Enter a valid email address.').max(191);

const fields = {
  fullName: z.string().trim().min(2, 'Enter the full name.').max(120),
  staffRole: z.enum(STAFF_JOBS),
  email,
  phone: phone.nullish(),
  photoUrl: photoUrl.nullish(),
  employeeCode: z.string().trim().max(40).nullish(),
  shift: z.string().trim().max(120).nullish(),
  features: z.array(z.enum(STAFF_FEATURES)).max(STAFF_FEATURES.length),
};

export const createStaffSchema = z.object({ ...fields, password });
export const updateStaffSchema = z
  .object({ ...fields, password, isActive: z.boolean() })
  .partial()
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: 'Nothing to change.' });
export const staffPasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(200),
  newPassword: z.string().max(200),
});

// ── dependencies (replaced in tests) ─────────────────────────────────

export interface StaffDeps {
  hash: (password: string) => Promise<string>;
  verify: (password: string, hash: string) => Promise<boolean>;
  emailCredentials: (input: { to: string; name: string; job: string; clinicName: string; password: string; loginUrl: string }) => Promise<void>;
  endSessions: (userId: string, exceptSessionId?: string | null) => Promise<void>;
  deleteAccount: (userId: string) => Promise<void>;
  loginUrl: () => string;
}

const escapeHtml = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function emailCredentials(input: { to: string; name: string; job: string; clinicName: string; password: string; loginUrl: string }): Promise<void> {
  const clinic = escapeHtml(input.clinicName);
  await sendSystemEmail({
    to: input.to,
    subject: `Your ${input.clinicName} staff login`,
    text: `${input.name}, ${input.clinicName} has created your ${input.job} login.\nSign in: ${input.loginUrl}\nEmail: ${input.to}\nPassword: ${input.password}\nChange this password after you sign in (Settings).`,
    html: emailLayout({
      title: `Your ${input.clinicName} staff login`,
      preview: `Sign in to ${input.clinicName} with your new staff account`,
      contentHtml:
        emailHeading(`Welcome, ${escapeHtml(input.name)}`) +
        emailSubtitle(`${clinic} has created your ${escapeHtml(input.job)} login.`) +
        emailDetails([
          { label: 'Sign-in page', value: escapeHtml(input.loginUrl) },
          { label: 'Email', value: escapeHtml(input.to) },
          { label: 'Password', value: escapeHtml(input.password), highlight: true },
        ]) +
        emailButton(input.loginUrl, 'Sign in') +
        emailNote('Change this password after you sign in: Settings → Account.'),
    }),
  });
}

const defaultDeps: StaffDeps = {
  hash: hashPassword,
  verify: verifyPassword,
  emailCredentials,
  endSessions: async (userId, exceptSessionId) => {
    await revokeUserSessions(userId, exceptSessionId ? { exceptSessionId } : {});
  },
  deleteAccount: deleteMemberAccount,
  loginUrl: () => `${publicSiteUrl() || ''}/login`,
};

// ── helpers ──────────────────────────────────────────────────────────

const select = {
  id: true,
  userId: true,
  staffRole: true,
  fullName: true,
  email: true,
  phone: true,
  photoUrl: true,
  employeeCode: true,
  shift: true,
  permissions: true,
  isActive: true,
  createdAt: true,
} as const;

interface StaffRow {
  id: string;
  userId: string | null;
  staffRole: string;
  fullName: string;
  email: string;
  phone: string | null;
  photoUrl: string | null;
  employeeCode: string | null;
  shift: string | null;
  permissions: unknown;
  isActive: boolean;
  createdAt: Date;
}

export function toStaffDto(r: StaffRow, lastActiveAt: Date | null = null) {
  return {
    id: r.id,
    staffRole: r.staffRole,
    roleLabel: jobLabel(r.staffRole),
    name: r.fullName,
    email: r.email,
    phone: r.phone,
    photoUrl: r.photoUrl,
    employeeCode: r.employeeCode,
    shift: r.shift,
    features: normalizeFeatures(r.permissions),
    isActive: r.isActive,
    /** False when the account behind it was deleted elsewhere; a new password restores it. */
    hasLogin: Boolean(r.userId),
    lastActiveAt: lastActiveAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  };
}
export type StaffDto = ReturnType<typeof toStaffDto>;

const EMAIL_TAKEN = 'An account with this email already exists. Use a different email.';
const emailTaken = () => new ConflictError(EMAIL_TAKEN, { details: { field: 'email' } });

async function assertEmailFree(address: string, exceptUserId?: string | null): Promise<void> {
  // systemDb justification: User is global (email is unique across tenants).
  const user = await systemDb.user.findUnique({ where: { email: address }, select: { id: true } });
  if (user && user.id !== exceptUserId) throw emailTaken();
}

/** Turns a lost race on the unique email into the same message as the check. */
async function guardEmail<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') throw emailTaken();
    throw error;
  }
}

async function loadStaff(db: TenantDb, id: string): Promise<StaffRow> {
  const row = await db.clinicStaff.findFirst({ where: { id }, select });
  if (!row) throw new NotFoundError('Staff member');
  return row;
}

/** The profile every dashboard reads, so the clinic menus and header look right. */
async function accountData(db: TenantDb, ctx: AuthContext, input: { email: string; passwordHash: string; fullName: string; phone: string | null; photoUrl: string | null; clinicName: string }) {
  const owner = await db.profile.findFirst({ where: { userId: ctx.userId }, select: { businessName: true, businessType: true } });
  return {
    email: input.email,
    passwordHash: input.passwordHash,
    role: STAFF_ROLE,
    // Created by the admin, who vouches for the address.
    isVerified: true,
    isEmailVerified: true,
    profile: {
      create: {
        tenantId: ctx.tenantId,
        email: input.email,
        fullName: input.fullName,
        role: STAFF_ROLE,
        phoneNumber: input.phone,
        avatarUrl: input.photoUrl,
        businessName: owner?.businessName ?? input.clinicName,
        businessType: owner?.businessType ?? 'Medical & Allied Health',
        betaFeatures: [],
      },
    },
  };
}

// ── admin operations ─────────────────────────────────────────────────

export interface CreatedStaff {
  staff: StaffDto;
  emailed: boolean;
  /** Shown to the admin only when the email could not be sent. */
  temporaryPassword?: string;
}

async function sendCredentials(row: StaffRow, clinicName: string, plain: string, deps: StaffDeps): Promise<boolean> {
  try {
    await deps.emailCredentials({ to: row.email, name: row.fullName, job: jobLabel(row.staffRole), clinicName, password: plain, loginUrl: deps.loginUrl() });
    return true;
  } catch (error) {
    log.warn('staff credentials email failed', { staffId: row.id, err: error });
    return false;
  }
}

export async function createStaff(db: TenantDb, ctx: AuthContext, body: z.infer<typeof createStaffSchema>, deps: StaffDeps = defaultDeps): Promise<CreatedStaff> {
  assertAdmin(ctx);
  const clinic = await db.clinic.findFirst({ select: { id: true, clinicName: true } });
  if (!clinic) throw new NotFoundError('Clinic', { details: { hint: 'Complete Business Setup first.' } });
  const address = normalizeEmail(body.email);
  await assertEmailFree(address);
  const features = normalizeFeatures(body.features);
  if (!features.length) throw new ValidationError('Choose at least one feature this person can use.', { details: { field: 'features' } });

  const account = await accountData(db, ctx, {
    email: address,
    passwordHash: await deps.hash(body.password),
    fullName: body.fullName,
    phone: body.phone || null,
    photoUrl: body.photoUrl || null,
    clinicName: clinic.clinicName,
  });
  // The account and the staff record are one insert, so neither can exist alone.
  const user = await guardEmail(() =>
    systemDb.user.create({
      data: {
        ...account,
        clinicStaff: {
          create: {
            tenantId: ctx.tenantId,
            clinicId: clinic.id,
            staffRole: body.staffRole,
            fullName: body.fullName,
            email: address,
            phone: body.phone || null,
            photoUrl: body.photoUrl || null,
            employeeCode: body.employeeCode || null,
            shift: body.shift || null,
            permissions: features,
            createdBy: ctx.userId,
          },
        },
      },
      select: { clinicStaff: { select } },
    }),
  );
  const row = user.clinicStaff as StaffRow;
  const emailed = await sendCredentials(row, clinic.clinicName, body.password, deps);
  await notifyAdmins(db, ctx.tenantId, { type: 'staff_created', title: `Login created for ${row.fullName}`, body: `${jobLabel(row.staffRole)} · ${row.email}`, href: '/healthcare/staff', actorUserId: ctx.userId });
  log.info('staff created', { staffId: row.id, job: row.staffRole, by: ctx.userId, emailed });
  return { staff: toStaffDto(row), emailed, temporaryPassword: emailed ? undefined : body.password };
}

export async function updateStaff(db: TenantDb, ctx: AuthContext, id: string, body: z.infer<typeof updateStaffSchema>, deps: StaffDeps = defaultDeps): Promise<StaffDto> {
  assertAdmin(ctx);
  const before = await loadStaff(db, id);
  const address = body.email !== undefined ? normalizeEmail(body.email) : before.email;
  if (address !== before.email || !before.userId) await assertEmailFree(address, before.userId);
  const features = body.features !== undefined ? normalizeFeatures(body.features) : null;
  if (features && !features.length) throw new ValidationError('Choose at least one feature this person can use.', { details: { field: 'features' } });
  if (body.isActive === true && !before.userId && !body.password) throw new ValidationError('This login was deleted. Set a new password to restore it.', { details: { field: 'password' } });

  const passwordHash = body.password ? await deps.hash(body.password) : undefined;
  const next = {
    fullName: body.fullName ?? before.fullName,
    staffRole: body.staffRole ?? before.staffRole,
    email: address,
    phone: body.phone !== undefined ? body.phone || null : before.phone,
    photoUrl: body.photoUrl !== undefined ? body.photoUrl || null : before.photoUrl,
    employeeCode: body.employeeCode !== undefined ? body.employeeCode || null : before.employeeCode,
    shift: body.shift !== undefined ? body.shift || null : before.shift,
    isActive: body.isActive ?? before.isActive,
    ...(features ? { permissions: features } : {}),
  };

  let userId = before.userId;
  await guardEmail(async () => {
    if (userId) {
      await systemDb.user.update({
        where: { id: userId },
        // `isVerified: false` is how sign-in and token rotation refuse a suspended account.
        data: { email: next.email, isVerified: next.isActive, ...(passwordHash ? { passwordHash } : {}) },
      });
      await systemDb.profile.updateMany({ where: { userId }, data: { email: next.email, fullName: next.fullName, phoneNumber: next.phone, avatarUrl: next.photoUrl } });
    } else if (passwordHash) {
      const clinic = await db.clinic.findFirst({ select: { clinicName: true } });
      const account = await accountData(db, ctx, { ...next, passwordHash, clinicName: clinic?.clinicName ?? '' });
      userId = (await systemDb.user.create({ data: { ...account, isVerified: next.isActive }, select: { id: true } })).id;
    }
  });
  await db.clinicStaff.updateMany({ where: { id }, data: { ...next, userId } });

  // New credentials or a suspension take effect on every device at once.
  const credentialsChanged = Boolean(passwordHash) || next.email !== before.email;
  if (userId && (credentialsChanged || (before.isActive && !next.isActive))) {
    await deps.endSessions(userId).catch((error: unknown) => log.warn('could not end staff sessions', { staffId: id, err: error }));
  }
  if (credentialsChanged || next.isActive !== before.isActive) {
    const title = next.isActive !== before.isActive ? `${next.fullName} ${next.isActive ? 'reactivated' : 'suspended'}` : `Credentials updated for ${next.fullName}`;
    await notifyAdmins(db, ctx.tenantId, { type: 'staff_updated', title, body: jobLabel(next.staffRole), href: '/healthcare/staff', actorUserId: ctx.userId });
  }
  log.info('staff updated', { staffId: id, by: ctx.userId, credentialsChanged, active: next.isActive });
  return toStaffDto(await loadStaff(db, id));
}

export async function removeStaff(db: TenantDb, ctx: AuthContext, id: string, deps: StaffDeps = defaultDeps): Promise<{ removed: true }> {
  assertAdmin(ctx);
  const row = await loadStaff(db, id);
  // The account first: if that fails, the row is still there to try again.
  if (row.userId) await deps.deleteAccount(row.userId);
  await db.clinicStaff.deleteMany({ where: { id } });
  await notifyAdmins(db, ctx.tenantId, { type: 'staff_removed', title: `${row.fullName} removed from staff`, body: jobLabel(row.staffRole), href: '/healthcare/staff', actorUserId: ctx.userId });
  log.info('staff removed', { staffId: id, by: ctx.userId });
  return { removed: true };
}

// ── the staff member's own account ───────────────────────────────────

export function requireStaff(ctx: AuthContext): NonNullable<AuthContext['staff']> {
  if (!ctx.staff) throw new ForbiddenError('This is available to clinic staff logins only.');
  return ctx.staff;
}

export async function changeStaffPassword(db: TenantDb, ctx: AuthContext, body: z.infer<typeof staffPasswordSchema>, deps: StaffDeps = defaultDeps): Promise<{ changed: true }> {
  const me = requireStaff(ctx);
  // systemDb justification: User is global; keyed by the caller's own id.
  const user = await systemDb.user.findUnique({ where: { id: ctx.userId }, select: { email: true, passwordHash: true } });
  if (!user) throw new NotFoundError('Account');
  if (!(await deps.verify(body.currentPassword, user.passwordHash))) throw new ValidationError('Your current password is incorrect.', { details: { field: 'currentPassword' } });
  const problem = passwordProblem(body.newPassword, { email: user.email, current: body.currentPassword });
  if (problem) throw new ValidationError(problem, { details: { field: 'newPassword' } });

  await systemDb.user.update({ where: { id: ctx.userId }, data: { passwordHash: await deps.hash(body.newPassword) } });
  await deps.endSessions(ctx.userId, ctx.sessionId).catch((error: unknown) => log.warn('could not end other sessions', { err: error }));
  const row = await db.clinicStaff.findFirst({ where: { id: me.id }, select: { fullName: true, staffRole: true } });
  await notifyAdmins(db, ctx.tenantId, { type: 'staff_password_changed', title: `${row?.fullName ?? 'A staff member'} changed their password`, body: `Sign-in: ${user.email}`, href: '/healthcare/staff', actorUserId: ctx.userId });
  return { changed: true };
}
