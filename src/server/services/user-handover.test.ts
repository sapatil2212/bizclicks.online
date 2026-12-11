import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Prisma } from '@prisma/client';

const calls = vi.hoisted(() => ({ log: [] as string[], user: null as unknown, profile: null as unknown, contact: null as unknown }));

vi.mock('@/lib/auth-sessions', () => ({ revokeUserSessions: vi.fn(async () => { calls.log.push('sessions'); }) }));
vi.mock('../kernel', async (original) => {
  const model = (name: string) => ({
    updateMany: async ({ where, data }: { where: { userId: string }; data: { userId: string } }) => { calls.log.push(`${name}:${where.userId}->${data.userId}`); return { count: 1 }; },
    findFirst: async () => calls.contact,
  });
  const base: Record<string, unknown> = {
    user: { findUnique: async () => calls.user, deleteMany: async () => { calls.log.push('delete'); return { count: 1 }; } },
    profile: { findUnique: async () => calls.profile },
  };
  const systemDb: unknown = new Proxy(base, { get: (t, k: string) => (k === '$transaction' ? (fn: (tx: unknown) => unknown) => fn(systemDb) : (t[k] ?? model(k))) });
  return { ...(await original<typeof import('../kernel')>()), systemDb };
});

import { deleteMemberAccount, HANDED_OVER_MODELS } from './user-handover';

beforeEach(() => {
  calls.log = [];
  calls.user = { id: 'staff-1', _count: { tenantsOwned: 0 } };
  calls.profile = { tenant: { ownerUserId: 'owner-1' } };
  calls.contact = null;
});

describe('deleteMemberAccount', () => {
  it('hands the patients they registered to the owner before deleting the account', async () => {
    await deleteMemberAccount('staff-1');
    expect(calls.log).toContain('contact:staff-1->owner-1');
    expect(calls.log[0]).toBe('sessions');
    expect(calls.log.at(-1)).toBe('delete');
  });

  it('finds the owner through their contacts when they were removed from the team first', async () => {
    calls.profile = { tenant: null };
    calls.contact = { tenant: { ownerUserId: 'owner-2' } };
    await deleteMemberAccount('staff-1');
    expect(calls.log).toContain('contact:staff-1->owner-2');
  });

  it('refuses to delete a workspace owner', async () => {
    calls.user = { id: 'owner-1', _count: { tenantsOwned: 1 } };
    await expect(deleteMemberAccount('owner-1')).rejects.toThrow(/owns a workspace/);
    expect(calls.log).toEqual([]);
  });

  it('does nothing for an account that is already gone', async () => {
    calls.user = null;
    await expect(deleteMemberAccount('x')).resolves.toBeUndefined();
    expect(calls.log).toEqual([]);
  });

  // A new model that cascades from User would silently lose clinic data again.
  it('covers every workspace record that is deleted along with a user', () => {
    const personal = ['RefreshToken', 'UserSession', 'WorkspaceMember', 'Profile', 'Tenant', 'BusinessProfile'];
    const cascading = Prisma.dmmf.datamodel.models
      .filter((m) => m.fields.some((f) => f.type === 'User' && f.relationOnDelete === 'Cascade' && f.relationFromFields?.includes('userId')))
      .map((m) => m.name)
      .filter((n) => !personal.includes(n));
    const handed = HANDED_OVER_MODELS.map((m) => m.charAt(0).toUpperCase() + m.slice(1));
    expect(cascading.filter((n) => !handed.includes(n))).toEqual([]);
  });
});
