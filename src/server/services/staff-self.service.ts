/**
 * What a signed-in clinic staff member sees on their own dashboard: who they
 * are, which features they have, and (with access to appointments or the
 * queue) today's numbers and who is next.
 */

import { jobLabel } from '@/lib/auth/staff-access';

import { NotFoundError, type AuthContext, type TenantDb } from '../kernel';
import { CLINIC_TIME_ZONE } from './appointment.service';
import { todayIn } from './availability';
import { doctorTitle } from './booking-notify';
import { requireStaff } from './clinic-staff.service';

export async function staffOverview(db: TenantDb, ctx: AuthContext, now = new Date()) {
  const me = requireStaff(ctx);
  const row = await db.clinicStaff.findFirst({
    where: { id: me.id },
    select: { fullName: true, email: true, photoUrl: true, shift: true, employeeCode: true, staffRole: true, clinic: { select: { id: true, clinicName: true } } },
  });
  if (!row) throw new NotFoundError('Staff member');

  const today = todayIn(CLINIC_TIME_ZONE, now);
  const base = {
    today,
    clinicName: row.clinic.clinicName,
    staff: { name: row.fullName, email: row.email, photoUrl: row.photoUrl, shift: row.shift, employeeCode: row.employeeCode, role: row.staffRole, roleLabel: jobLabel(row.staffRole), features: [...me.features] },
  };
  if (!me.features.includes('appointments') && !me.features.includes('live_queue')) return { ...base, day: null };

  const day = new Date(`${today}T00:00:00.000Z`);
  const clinicId = row.clinic.id;
  const [rows, upcoming] = await Promise.all([
    db.appointment.findMany({
      where: { clinicId, appointmentDate: day },
      orderBy: [{ appointmentTime: 'asc' }],
      take: 300,
      select: {
        id: true,
        appointmentTime: true,
        status: true,
        patientName: true,
        remindersSent: true,
        contact: { select: { name: true } },
        doctor: { select: { doctorName: true } },
        consultation: { select: { status: true } },
      },
    }),
    db.appointment.count({ where: { clinicId, status: 'scheduled', appointmentDate: { gt: day } } }),
  ]);
  const items = rows.map((a) => {
    const token = (a.remindersSent as { token?: unknown } | null)?.token;
    const state = a.status === 'scheduled' ? (a.consultation?.status === 'in_progress' ? 'with_doctor' : 'waiting') : a.status === 'completed' ? 'done' : a.status;
    return { id: a.id, time: a.appointmentTime, patient: a.patientName || a.contact?.name || 'Patient', doctor: a.doctor ? doctorTitle(a.doctor.doctorName) : null, token: typeof token === 'number' ? token : null, state };
  });
  const count = (s: string) => items.filter((i) => i.state === s).length;
  return {
    ...base,
    day: {
      total: items.filter((i) => i.state !== 'cancelled').length,
      waiting: count('waiting'),
      withDoctor: count('with_doctor'),
      done: count('done'),
      cancelled: count('cancelled'),
      upcoming,
      items: items.filter((i) => i.state !== 'cancelled'),
    },
  };
}
