import type { StaffFeature, StaffJob } from '@/lib/auth/staff-access';
import type { DirectoryDoctor } from '@/components/healthcare/api';

export interface StaffMember {
  id: string;
  staffRole: StaffJob;
  roleLabel: string;
  name: string;
  email: string;
  phone: string | null;
  photoUrl: string | null;
  employeeCode: string | null;
  shift: string | null;
  features: StaffFeature[];
  isActive: boolean;
  hasLogin: boolean;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface LeaveSummary {
  id: string;
  kind: string;
  reason: string | null;
  startDate: string;
  endDate: string;
  phase: 'upcoming' | 'ongoing' | 'ended' | 'cancelled';
  affected: number;
}

export interface DoctorCardData extends DirectoryDoctor {
  login: { email: string; lastActiveAt: string | null } | null;
  todayCount: number;
  upcomingCount: number;
  status: 'available' | 'off_today' | 'on_leave';
  currentLeave: LeaveSummary | null;
  nextLeave: LeaveSummary | null;
}

export interface Directory {
  /** False until the Staff & Doctors migration is applied. */
  available: boolean;
  hasClinic: boolean;
  today: string;
  clinicName: string | null;
  doctors: DoctorCardData[];
  staff: StaffMember[];
}

export interface LeaveAppointment {
  id: string;
  appointmentId: string;
  ref: string;
  patient: string;
  phone: string | null;
  date: string;
  time: string;
  outcome: string;
  leaveNotice: string;
  leaveError: string | null;
  restoreNotice: string;
  restoreError: string | null;
}

export interface Leave {
  id: string;
  doctorId: string;
  kind: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: string;
  phase: 'upcoming' | 'ongoing' | 'ended' | 'cancelled';
  createdAt: string;
  cancelledAt: string | null;
  counts: { affected: number; told: number; untold: number; reinstated: number; notReinstated: number; toldBack: number; pending: number; retryable: number };
  appointments: LeaveAppointment[];
}

export interface LeavePreview {
  total: number;
  messageable: number;
  appointments: Array<{ id: string; patient: string; phone: string | null; date: string; time: string; canMessage: boolean }>;
}

// ── formatting shared by the page's components ───────────────────────

export const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });

export const fmtRange = (start: string, end: string) => (start === end ? fmtDay(start) : `${fmtDay(start)} – ${fmtDay(end)}`);

export const fmtTime = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) ? `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}` : t;
};

export function ago(iso: string | null): string {
  if (!iso) return 'Never signed in';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 300) return 'Active now';
  if (s < 3600) return `Active ${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `Active ${Math.floor(s / 3600)}h ago`;
  return `Active ${Math.floor(s / 86400)}d ago`;
}

export const drName = (n: string) => (/^dr\.?\s/i.test(n) ? n : `Dr. ${n}`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
