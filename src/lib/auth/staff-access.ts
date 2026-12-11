/**
 * What a clinic staff login (User.role "clinic_staff") may open: reception /
 * front desk and billing counter accounts the clinic admin creates on the
 * Staff & Doctors page.
 *
 * Each person has a list of features (ClinicStaff.permissions). Two gates,
 * the same shape as doctor logins (doctor-access.ts):
 *
 *   proxy          knows only the role from the JWT, so it enforces the
 *                  ceiling: whatever any staff member could be given.
 *   createHandler  knows the person (the ClinicStaff row, read per request),
 *                  so it enforces exactly their features. Changing someone's
 *                  features takes effect on their next request.
 *
 * Deny by default: an API route is closed to staff until it is listed here.
 * A rule that needs a feature must point at a kernel route (createHandler /
 * createRawHandler); older routes that read the JWT themselves are never
 * reached by the second gate.
 *
 * Kept free of server imports so the proxy and the UI can use it.
 */

import { SEGMENTS } from '@/lib/business/terminology';

export const STAFF_ROLE = 'clinic_staff';

export function isStaffRole(role: string | null | undefined): boolean {
  return role === STAFF_ROLE;
}

// ── features and job roles ───────────────────────────────────────────

export const STAFF_FEATURES = ['appointments', 'appointments_manage', 'live_queue', 'patients', 'prescriptions', 'inbox'] as const;
export type StaffFeature = (typeof STAFF_FEATURES)[number];

export const FEATURE_INFO: Record<StaffFeature, { label: string; description: string }> = {
  appointments: { label: 'View appointments', description: 'See the appointment list, patient contact details and today’s schedule.' },
  appointments_manage: { label: 'Manage appointments', description: 'Book walk-ins, reschedule, cancel, send reminders and mark visits done.' },
  live_queue: { label: 'Live queue', description: 'Call the next patient, move tokens and open the waiting-room screen.' },
  patients: { label: 'Patient directory', description: 'Find patients, their contact details and visit history. Medical notes stay hidden.' },
  prescriptions: { label: 'Prescriptions', description: 'View, print and resend finalized prescriptions from the patient’s record.' },
  inbox: { label: 'WhatsApp inbox', description: 'Read and reply to patient chats.' },
};

/** Features that make no sense without another one; ticking them ticks these too. */
export const FEATURE_REQUIRES: Partial<Record<StaffFeature, StaffFeature[]>> = {
  appointments_manage: ['appointments'],
  prescriptions: ['patients'],
};

export const STAFF_JOBS = ['reception', 'billing'] as const;
export type StaffJob = (typeof STAFF_JOBS)[number];

export const JOB_INFO: Record<StaffJob, { label: string; description: string; defaults: StaffFeature[] }> = {
  reception: {
    label: 'Reception / Front Desk',
    description: 'Books and manages appointments, runs the queue and answers patients.',
    defaults: ['appointments', 'appointments_manage', 'live_queue', 'patients', 'inbox'],
  },
  billing: {
    label: 'Billing Counter',
    description: 'Looks up visits and patients, and prints prescriptions.',
    defaults: ['appointments', 'patients', 'prescriptions'],
  },
};

export function jobLabel(job: string): string {
  return JOB_INFO[job as StaffJob]?.label ?? 'Staff';
}

/** Stored JSON → known features, with required ones added. Unknown values are dropped. */
export function normalizeFeatures(value: unknown): StaffFeature[] {
  const picked = new Set<StaffFeature>();
  const add = (f: StaffFeature) => {
    picked.add(f);
    for (const r of FEATURE_REQUIRES[f] ?? []) add(r);
  };
  if (Array.isArray(value)) for (const v of value) if ((STAFF_FEATURES as readonly unknown[]).includes(v)) add(v as StaffFeature);
  return STAFF_FEATURES.filter((f) => picked.has(f));
}

// ── pages ────────────────────────────────────────────────────────────

/** Dashboard pages a staff login can open, and the feature each one needs. */
export const STAFF_PAGES: ReadonlyArray<{ path: string; needs: StaffFeature | null }> = [
  { path: '/dashboard', needs: null },
  { path: '/settings', needs: null },
  { path: '/healthcare/appointments', needs: 'appointments' },
  { path: '/healthcare/live-queue', needs: 'live_queue' },
  { path: '/healthcare/patients', needs: 'patients' },
  { path: '/inbox', needs: 'inbox' },
];

const APP_ROOTS = new Set([
  'dashboard', 'inbox', 'contacts', 'pipelines', 'campaigns', 'automations', 'settings', 'templates', 'flows',
  'healthcare', 'connections', 'subscription', 'admin', 'reviews', 'sequences',
]);

function underPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * True when staff with `features` may open this page. Pages outside the app
 * (public site, waiting-room screen, login) are always fine.
 */
export function isStaffPageAllowed(path: string, features: readonly string[] = STAFF_FEATURES): boolean {
  const root = path.split('/')[1] ?? '';
  if (!APP_ROOTS.has(root) && !Object.hasOwn(SEGMENTS, root)) return true;
  return STAFF_PAGES.some((p) => underPrefix(path, p.path) && (p.needs === null || features.includes(p.needs)));
}

// ── APIs ─────────────────────────────────────────────────────────────

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
interface ApiRule {
  pattern: RegExp;
  methods: readonly Method[];
  /** Any one of these is enough; null = every staff login. */
  needs: readonly StaffFeature[] | null;
}

const ID = '[0-9a-fA-F-]{36}';
const api = (needs: StaffFeature | StaffFeature[] | null, pattern: string, ...methods: Method[]): ApiRule => ({
  pattern: new RegExp(`^/api/${pattern}/?$`),
  methods,
  needs: needs === null ? null : Array.isArray(needs) ? needs : [needs],
});

export const STAFF_API_RULES: readonly ApiRule[] = [
  // Session and sign-in plumbing; pages that need no account at all.
  api(null, 'auth/(login|logout|refresh|session)', 'GET', 'POST'),
  api(null, 'auth/sessions', 'GET', 'DELETE'),
  api(null, `auth/sessions/${ID}`, 'DELETE'),
  api(null, 'auth/reset-password-otp', 'POST'),
  api(null, 'announcements', 'GET'),
  api(null, 'notifications', 'GET'),
  api(null, 'cms/public-settings', 'GET'),
  api(null, 'public/.+', 'GET', 'POST'),

  // The staff member's own dashboard and account.
  api(null, 'healthcare/me/staff', 'GET'),
  api(null, 'healthcare/me/staff/password', 'PATCH'),

  // Appointments. Deleting them stays with the admin.
  api('appointments', 'healthcare/appointments/board', 'GET'),
  api('appointments', `healthcare/appointments/board/${ID}`, 'GET'),
  api('appointments', 'booking-link', 'GET'),
  api('appointments_manage', 'healthcare/appointments/board', 'POST'),
  api('appointments_manage', `healthcare/appointments/board/${ID}`, 'PATCH'),
  api('appointments_manage', 'appointments/availability', 'GET'),

  // Live queue. Calling a patient in opens the visit for the doctor.
  api('live_queue', 'healthcare/live-queue', 'GET'),
  api('live_queue', 'healthcare/live-queue/(call-next|move)', 'POST'),
  api('live_queue', `healthcare/consultations/queue/${ID}/status`, 'POST'),

  // Patients: read only; the record is stripped of clinical notes for staff.
  api('patients', 'healthcare/patients', 'GET'),
  api('patients', `healthcare/patients/${ID}`, 'GET'),
  api('prescriptions', `healthcare/prescriptions/${ID}/pdf`, 'GET'),
  api('prescriptions', `healthcare/prescriptions/${ID}/send`, 'POST'),

  // WhatsApp inbox: read and reply. Deleting or clearing chats stays with the admin.
  api('inbox', 'inbox/(conversations|counts|agents|quick-replies|templates)', 'GET'),
  api('inbox', `inbox/conversations/${ID}`, 'GET'),
  api('inbox', `inbox/conversations/${ID}/context`, 'GET'),
  api('inbox', `inbox/conversations/${ID}/prefs`, 'PATCH'),
  api('inbox', `inbox/contacts/${ID}/notes`, 'POST', 'DELETE'),
  api('inbox', `inbox/contacts/${ID}/tags`, 'POST', 'DELETE'),
  api('inbox', 'inbox/media/upload', 'POST'),
  api('inbox', `conversations/${ID}`, 'GET', 'PATCH'),
  api('inbox', `conversations/${ID}/read`, 'POST'),
  api('inbox', `conversations/${ID}/messages`, 'GET', 'POST'),
  api('inbox', `conversations/${ID}/messages/${ID}/reaction`, 'PUT'),
  api('inbox', 'tags', 'GET'),
  api('inbox', 'whatsapp/media/[^/]+', 'GET'),
  // A count only, and the sidebar asks for it on every page.
  api(null, 'inbox/unread-count', 'GET'),
  // Files the server already serves by unguessable name.
  api(null, 'inbox/media/[^/]+', 'GET'),
  api(null, 'uploads/[^/]+/[^/]+', 'GET'),
];

/** `features` defaults to everything: the ceiling the proxy enforces. */
export function isStaffApiAllowed(method: string, path: string, features: readonly string[] = STAFF_FEATURES): boolean {
  const m = method.toUpperCase();
  if (m === 'OPTIONS' || m === 'HEAD') return true;
  return STAFF_API_RULES.some(
    (r) => r.pattern.test(path) && (r.methods as readonly string[]).includes(m) && (r.needs === null || r.needs.some((f) => features.includes(f))),
  );
}

export const STAFF_DENIED_MESSAGE = 'Your account does not have access to this. Ask the clinic admin.';
