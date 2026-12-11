/**
 * Staff & Doctors page.
 *
 *   GET    /api/healthcare/staff                          everyone, as cards
 *   POST   /api/healthcare/staff                          add a staff member
 *   PATCH  /api/healthcare/staff/[id]                     edit, change credentials, suspend
 *   DELETE /api/healthcare/staff/[id]                     remove (account deleted)
 *
 *   GET    /api/healthcare/doctors/[id]/leaves            a doctor's leaves
 *   POST   /api/healthcare/doctors/[id]/leaves            add a leave
 *   GET    /api/healthcare/doctors/[id]/leaves/preview    who a leave would affect
 *   POST   /api/healthcare/doctors/[id]/leaves/release    cancel an off-day typed on the profile
 *   GET    /api/healthcare/leaves/[id]                    one leave, with each patient
 *   PATCH  /api/healthcare/leaves/[id]                    change its dates
 *   POST   /api/healthcare/leaves/[id]/cancel             cancel it and reinstate
 *   POST   /api/healthcare/leaves/[id]/resend             retry messages that failed
 *
 *   GET    /api/healthcare/me/staff                       staff member's own dashboard
 *   PATCH  /api/healthcare/me/staff/password              ... and password
 *
 * Doctors themselves are created and edited through the existing
 * /api/healthcare/doctors routes, so the rules are the same as in Business
 * Setup. Admin only: the allowlists keep doctors and staff out, and every
 * service checks again.
 */

import { z } from 'zod';

import { leavePhase, listBlockedDates } from '@/lib/healthcare/doctor-leave';

import { ConflictError, createHandler, getLogger, systemDb, type AuthContext, type TenantDb } from '../kernel';
import { CLINIC_TIME_ZONE } from '../services/appointment.service';
import { todayIn, weekdayOf } from '../services/availability';
import { assertCanManageDoctorLogins as assertAdmin } from '../services/doctor-login.service';
import { changeStaffPassword, createStaff, createStaffSchema, removeStaff, staffPasswordSchema, toStaffDto, updateStaff, updateStaffSchema } from '../services/clinic-staff.service';
import { cancelLeave, cancelLeaveSchema, createLeave, createLeaveSchema, getLeave, leaveRangeSchema, listLeaves, previewLeave, releaseDateSchema, releaseProfileDate, resendLeaveMessages, updateLeave, updateLeaveSchema } from '../services/doctor-leave.service';
import { staffOverview } from '../services/staff-self.service';
import { doctorInclude, toDoctor } from './clinic-directory.controller';

const log = getLogger('staff-doctors');
const idParams = z.object({ id: z.string().uuid() });
const loose = z.any();

/** True for "this table does not exist": the migration has not been applied yet. */
const isMissingTable = (error: unknown) => ['P2021', 'P2022'].includes((error as { code?: string }).code ?? '');

async function directory(db: TenantDb, ctx: AuthContext, now = new Date()) {
  assertAdmin(ctx);
  const today = todayIn(CLINIC_TIME_ZONE, now);
  const day = new Date(`${today}T00:00:00.000Z`);
  const clinic = await db.clinic.findFirst({ select: { id: true, clinicName: true } });
  if (!clinic) return { available: true, hasClinic: false, today, clinicName: null, doctors: [], staff: [] };

  const [doctors, todays, upcoming] = await Promise.all([
    db.doctor.findMany({ where: { clinicId: clinic.id }, include: doctorInclude, orderBy: { doctorName: 'asc' } }),
    db.appointment.groupBy({ by: ['doctorId'], where: { clinicId: clinic.id, appointmentDate: day, status: { not: 'cancelled' } }, _count: { _all: true } }),
    db.appointment.groupBy({ by: ['doctorId'], where: { clinicId: clinic.id, appointmentDate: { gte: day }, status: 'scheduled' }, _count: { _all: true } }),
  ]);

  // Everything above works before the migration; these two tables do not.
  let available = true;
  let staffRows: Array<Parameters<typeof toStaffDto>[0]> = [];
  let leaves: Array<{ id: string; doctorId: string; startDate: Date; endDate: Date; kind: string; reason: string | null; status: string; _count: { appointments: number } }> = [];
  try {
    [staffRows, leaves] = await Promise.all([
      db.clinicStaff.findMany({ where: { clinicId: clinic.id }, orderBy: [{ isActive: 'desc' }, { fullName: 'asc' }] }),
      db.doctorLeave.findMany({
        where: { clinicId: clinic.id, status: 'active', endDate: { gte: day } },
        orderBy: { startDate: 'asc' },
        select: { id: true, doctorId: true, startDate: true, endDate: true, kind: true, reason: true, status: true, _count: { select: { appointments: true } } },
      }),
    ]);
  } catch (error) {
    if (!isMissingTable(error)) throw error;
    log.warn('staff and leave tables missing (migration pending)');
    available = false;
  }

  // systemDb justification: User and UserSession are global; ids come from this tenant's own rows.
  const userIds = [...doctors.map((d) => d.userId), ...staffRows.map((s) => s.userId)].filter((id): id is string => Boolean(id));
  const [users, sessions] = userIds.length
    ? await Promise.all([
        systemDb.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } }),
        systemDb.userSession.groupBy({ by: ['userId'], where: { userId: { in: userIds } }, _max: { lastActiveAt: true } }).catch(() => []),
      ])
    : [[], []];
  const emailOf = new Map(users.map((u) => [u.id, u.email]));
  const activeOf = new Map(sessions.map((s) => [s.userId, s._max.lastActiveAt]));
  const todayOf = new Map(todays.map((g) => [g.doctorId, g._count._all]));
  const upcomingOf = new Map(upcoming.map((g) => [g.doctorId, g._count._all]));

  return {
    available,
    hasClinic: true,
    today,
    clinicName: clinic.clinicName,
    doctors: doctors.map((d) => {
      const dto = toDoctor(d as never);
      const own = leaves
        .filter((l) => l.doctorId === d.id)
        .map((l) => {
          const startDate = l.startDate.toISOString().slice(0, 10);
          const endDate = l.endDate.toISOString().slice(0, 10);
          return { id: l.id, kind: l.kind, reason: l.reason, startDate, endDate, phase: leavePhase({ status: l.status, startDate, endDate }, today), affected: l._count.appointments };
        });
      const blockedToday = listBlockedDates(d.dateExceptions).find((b) => b.date === today);
      const onLeave = own.find((l) => l.phase === 'ongoing') ?? null;
      return {
        ...dto,
        login: d.userId && emailOf.has(d.userId) ? { email: emailOf.get(d.userId)!, lastActiveAt: activeOf.get(d.userId)?.toISOString() ?? null } : null,
        todayCount: todayOf.get(d.id) ?? 0,
        upcomingCount: upcomingOf.get(d.id) ?? 0,
        status: onLeave || blockedToday ? 'on_leave' : dto.schedule.days[weekdayOf(today) as keyof typeof dto.schedule.days]?.enabled ? 'available' : 'off_today',
        currentLeave: onLeave,
        nextLeave: own.find((l) => l.phase === 'upcoming') ?? null,
      };
    }),
    staff: staffRows.map((s) => toStaffDto(s, s.userId ? (activeOf.get(s.userId) ?? null) : null)),
  };
}

/** Saving to a table that is not there yet: say so instead of a 500. */
async function needsMigration<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isMissingTable(error)) throw error;
    throw new ConflictError('Staff & Doctors needs a one-time database update. Ask your developer to apply the latest migration.');
  }
}

export const staffDoctorsController = {
  directory: createHandler({
    operation: 'staffDoctors.directory',
    auth: 'tenant',
    response: loose,
    handle: ({ ctx, db }) => directory(db, ctx as AuthContext),
  }),

  // ── staff ──────────────────────────────────────────────────────────
  createStaff: createHandler({
    operation: 'staff.create',
    auth: 'tenant',
    body: createStaffSchema,
    response: loose,
    status: 201,
    rateLimit: { limit: 20, windowMs: 10 * 60_000 },
    message: 'Staff member added.',
    handle: ({ ctx, db, body }) => needsMigration(() => createStaff(db, ctx as AuthContext, body)),
  }),
  updateStaff: createHandler({
    operation: 'staff.update',
    auth: 'tenant',
    params: idParams,
    body: updateStaffSchema,
    response: loose,
    message: 'Staff member updated.',
    handle: ({ ctx, db, params, body }) => needsMigration(() => updateStaff(db, ctx as AuthContext, params.id, body)),
  }),
  removeStaff: createHandler({
    operation: 'staff.remove',
    auth: 'tenant',
    params: idParams,
    response: loose,
    message: 'Staff member removed.',
    handle: ({ ctx, db, params }) => needsMigration(() => removeStaff(db, ctx as AuthContext, params.id)),
  }),

  // ── leaves ─────────────────────────────────────────────────────────
  listLeaves: createHandler({
    operation: 'doctorLeaves.list',
    auth: 'tenant',
    params: idParams,
    response: loose,
    handle: ({ ctx, db, params }) => needsMigration(() => listLeaves(db, ctx as AuthContext, params.id)),
  }),
  previewLeave: createHandler({
    operation: 'doctorLeaves.preview',
    auth: 'tenant',
    params: idParams,
    query: leaveRangeSchema,
    response: loose,
    handle: ({ ctx, db, params, query }) => previewLeave(db, ctx as AuthContext, params.id, query),
  }),
  createLeave: createHandler({
    operation: 'doctorLeaves.create',
    auth: 'tenant',
    params: idParams,
    body: createLeaveSchema,
    response: loose,
    status: 201,
    rateLimit: { limit: 20, windowMs: 60_000 },
    message: 'Leave added.',
    handle: ({ ctx, db, params, body }) => needsMigration(() => createLeave(db, ctx as AuthContext, params.id, body)),
  }),
  releaseDate: createHandler({
    operation: 'doctorLeaves.releaseDate',
    auth: 'tenant',
    params: idParams,
    body: releaseDateSchema,
    response: loose,
    rateLimit: { limit: 20, windowMs: 60_000 },
    message: 'Leave cancelled.',
    handle: ({ ctx, db, params, body }) => needsMigration(() => releaseProfileDate(db, ctx as AuthContext, params.id, body)),
  }),
  getLeave: createHandler({
    operation: 'doctorLeaves.get',
    auth: 'tenant',
    params: idParams,
    response: loose,
    handle: ({ ctx, db, params }) => needsMigration(() => getLeave(db, ctx as AuthContext, params.id)),
  }),
  updateLeave: createHandler({
    operation: 'doctorLeaves.update',
    auth: 'tenant',
    params: idParams,
    body: updateLeaveSchema,
    response: loose,
    rateLimit: { limit: 20, windowMs: 60_000 },
    message: 'Leave updated.',
    handle: ({ ctx, db, params, body }) => needsMigration(() => updateLeave(db, ctx as AuthContext, params.id, body)),
  }),
  cancelLeave: createHandler({
    operation: 'doctorLeaves.cancel',
    auth: 'tenant',
    params: idParams,
    body: cancelLeaveSchema,
    response: loose,
    rateLimit: { limit: 20, windowMs: 60_000 },
    message: 'Leave cancelled.',
    handle: ({ ctx, db, params, body }) => needsMigration(() => cancelLeave(db, ctx as AuthContext, params.id, body)),
  }),
  resendLeave: createHandler({
    operation: 'doctorLeaves.resend',
    auth: 'tenant',
    params: idParams,
    body: z.object({}).passthrough(),
    response: loose,
    rateLimit: { limit: 6, windowMs: 60_000 },
    handle: ({ ctx, db, params }) => needsMigration(() => resendLeaveMessages(db, ctx as AuthContext, params.id)),
  }),

  // ── the staff member's own account ─────────────────────────────────
  me: createHandler({
    operation: 'staffSelf.overview',
    auth: 'tenant',
    response: loose,
    rateLimit: { limit: 60, windowMs: 60_000 },
    handle: ({ ctx, db }) => staffOverview(db, ctx as AuthContext),
  }),
  changePassword: createHandler({
    operation: 'staffSelf.changePassword',
    auth: 'tenant',
    body: staffPasswordSchema,
    response: loose,
    rateLimit: { limit: 5, windowMs: 15 * 60_000 },
    message: 'Password changed.',
    handle: ({ ctx, db, body }) => changeStaffPassword(db, ctx as AuthContext, body),
  }),
};
