import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { assertRouteAllowedFor } from '@/server/kernel/handler';
import { ForbiddenError } from '@/server/kernel';
import { SEGMENTS } from '@/lib/business/terminology';
import { isStaffApiAllowed, isStaffPageAllowed, JOB_INFO, normalizeFeatures, STAFF_FEATURES, STAFF_JOBS, type StaffFeature } from './staff-access';

const ID = '3f2b8c1e-9a4d-4e2f-8b7a-1c2d3e4f5a6b';
const staffCtx = (features: StaffFeature[]) => ({ userId: 'u', email: 'a@b.c', role: 'clinic_staff', tenantId: 't', profileId: 'p', staff: { id: 's', job: 'reception', features } });

describe('staff features', () => {
  it('drops unknown values and adds what a feature needs', () => {
    expect(normalizeFeatures(['appointments_manage', 'root', 7])).toEqual(['appointments', 'appointments_manage']);
    expect(normalizeFeatures(['prescriptions'])).toEqual(['patients', 'prescriptions']);
    expect(normalizeFeatures('inbox')).toEqual([]);
    expect(normalizeFeatures(null)).toEqual([]);
  });

  it('gives each job a usable starting set', () => {
    for (const job of STAFF_JOBS) expect(normalizeFeatures(JOB_INFO[job].defaults)).toEqual(STAFF_FEATURES.filter((f) => JOB_INFO[job].defaults.includes(f)));
    expect(JOB_INFO.billing.defaults).not.toContain('inbox');
    expect(JOB_INFO.billing.defaults).not.toContain('appointments_manage');
  });
});

describe('staff pages', () => {
  it('opens only pages of the features given', () => {
    expect(isStaffPageAllowed('/dashboard', [])).toBe(true);
    expect(isStaffPageAllowed('/settings', [])).toBe(true);
    expect(isStaffPageAllowed('/inbox', [])).toBe(false);
    expect(isStaffPageAllowed('/inbox', ['inbox'])).toBe(true);
    expect(isStaffPageAllowed(`/healthcare/patients/${ID}`, ['patients'])).toBe(true);
  });

  it('never opens admin or clinical pages, whatever the features', () => {
    for (const page of ['/healthcare/staff', '/healthcare/setup', '/healthcare/consultations', `/healthcare/consultations/${ID}`, '/healthcare/prescription-settings', '/campaigns', '/connections', '/subscription', '/contacts', '/reviews', '/admin', '/healthcare/doctors/add', `/${Object.keys(SEGMENTS)[0]}/setup`]) {
      expect(isStaffPageAllowed(page), page).toBe(false);
    }
  });

  it('leaves public pages alone', () => {
    for (const page of ['/', '/login', '/pricing', '/book/sunrise']) expect(isStaffPageAllowed(page), page).toBe(true);
  });
});

describe('staff APIs', () => {
  it('reception with its usual features can do the front-desk work', () => {
    const f = JOB_INFO.reception.defaults;
    for (const [m, p] of [
      ['GET', '/api/healthcare/appointments/board'],
      ['POST', '/api/healthcare/appointments/board'],
      ['PATCH', `/api/healthcare/appointments/board/${ID}`],
      ['GET', '/api/appointments/availability'],
      ['POST', '/api/healthcare/live-queue/call-next'],
      ['POST', `/api/healthcare/consultations/queue/${ID}/status`],
      ['GET', `/api/healthcare/patients/${ID}`],
      ['POST', `/api/conversations/${ID}/messages`],
      ['GET', '/api/healthcare/me/staff'],
    ] as const) expect(isStaffApiAllowed(m, p, f), `${m} ${p}`).toBe(true);
    expect(isStaffApiAllowed('GET', `/api/healthcare/prescriptions/${ID}/pdf`, f)).toBe(false);
  });

  it('billing can look up and print, not change or chat', () => {
    const f = JOB_INFO.billing.defaults;
    expect(isStaffApiAllowed('GET', '/api/healthcare/appointments/board', f)).toBe(true);
    expect(isStaffApiAllowed('GET', `/api/healthcare/prescriptions/${ID}/pdf`, f)).toBe(true);
    for (const [m, p] of [['POST', '/api/healthcare/appointments/board'], ['PATCH', `/api/healthcare/appointments/board/${ID}`], ['GET', '/api/inbox/conversations'], ['GET', '/api/healthcare/live-queue']] as const) {
      expect(isStaffApiAllowed(m, p, f), `${m} ${p}`).toBe(false);
    }
  });

  it('keeps every admin, clinical and destructive API closed, even with all features', () => {
    for (const [m, p] of [
      ['GET', '/api/healthcare/staff'],
      ['POST', '/api/healthcare/staff'],
      ['PATCH', `/api/healthcare/staff/${ID}`],
      ['DELETE', `/api/healthcare/staff/${ID}`],
      ['POST', `/api/healthcare/doctors/${ID}/leaves`],
      ['POST', `/api/healthcare/leaves/${ID}/cancel`],
      ['PATCH', `/api/healthcare/doctors/${ID}`],
      ['POST', `/api/healthcare/doctors/${ID}/login/direct`],
      ['DELETE', `/api/healthcare/appointments/board/${ID}`],
      ['POST', '/api/healthcare/appointments/board/bulk-delete'],
      ['DELETE', `/api/healthcare/patients/${ID}`],
      ['PATCH', `/api/healthcare/patients/${ID}`],
      ['GET', `/api/healthcare/consultations/${ID}`],
      ['POST', '/api/healthcare/consultations/start'],
      ['GET', `/api/healthcare/documents/${ID}`],
      ['POST', '/api/healthcare/live-queue/display-link'],
      ['POST', '/api/supabase-compat'],
      ['POST', '/api/auth/update-user'],
      ['PATCH', '/api/auth/account'],
      ['GET', '/api/team/members'],
      ['POST', '/api/team/members'],
      ['GET', '/api/contacts'],
      ['GET', '/api/whatsapp/config'],
      ['POST', '/api/whatsapp/send'],
      ['POST', `/api/conversations/${ID}/clear`],
      ['DELETE', `/api/conversations/${ID}`],
      ['GET', '/api/whatsapp/utility-templates'],
      ['POST', '/api/whatsapp/utility-templates/bulk'],
    ] as const) expect(isStaffApiAllowed(m, p), `${m} ${p}`).toBe(false);
  });

  it('is enforced per person inside every kernel route', () => {
    expect(() => assertRouteAllowedFor(staffCtx(['appointments']) as never, 'GET', '/api/healthcare/appointments/board')).not.toThrow();
    expect(() => assertRouteAllowedFor(staffCtx(['appointments']) as never, 'POST', '/api/healthcare/appointments/board')).toThrow(ForbiddenError);
    expect(() => assertRouteAllowedFor(staffCtx([]) as never, 'GET', '/api/healthcare/patients')).toThrow(ForbiddenError);
    // A staff role without a staff record gets nothing but the basics.
    expect(() => assertRouteAllowedFor({ ...staffCtx([]), staff: null } as never, 'GET', '/api/inbox/conversations')).toThrow(ForbiddenError);
  });

  // The second gate only runs inside kernel routes, so a feature-gated rule
  // pointing at an older route would let every staff member through.
  it('puts feature-gated rules on kernel routes only', () => {
    const root = path.join(process.cwd(), 'src/app/api');
    const gated = [
      'healthcare/appointments/board', 'healthcare/appointments/board/[id]', 'appointments/availability', 'booking-link', 'healthcare/live-queue',
      'healthcare/live-queue/call-next', 'healthcare/live-queue/move', 'healthcare/consultations/queue/[appointmentId]/status', 'healthcare/patients',
      'healthcare/patients/[id]', 'healthcare/prescriptions/[id]/pdf', 'healthcare/prescriptions/[id]/send', 'inbox/conversations', 'inbox/counts', 'inbox/agents',
      'inbox/quick-replies', 'inbox/templates', 'inbox/conversations/[id]', 'inbox/conversations/[id]/context', 'inbox/conversations/[id]/prefs',
      'inbox/contacts/[contactId]/notes', 'inbox/contacts/[contactId]/tags', 'inbox/media/upload', 'conversations/[id]', 'conversations/[id]/read',
      'conversations/[id]/messages', 'conversations/[id]/messages/[messageId]/reaction', 'tags', 'whatsapp/media/[mediaId]',
    ];
    for (const route of gated) {
      const file = path.join(root, route, 'route.ts');
      expect(existsSync(file), route).toBe(true);
      expect(readFileSync(file, 'utf8'), route).toMatch(/[cC]ontroller|createHandler|createRawHandler/);
    }
  });
});
