/**
 * Deleting a member's account without deleting the clinic's data.
 *
 * Contacts, notes, tags, templates, deals and so on carry the `userId` of
 * whoever created them, with ON DELETE CASCADE to User. A receptionist or
 * doctor who books a walk-in creates that patient's Contact, so deleting
 * their account would delete the patient too, along with every appointment,
 * consultation, prescription and chat that hangs off the contact. Their
 * records are therefore handed to the workspace owner first, in the same
 * transaction as the delete.
 */

import { revokeUserSessions } from '@/lib/auth-sessions';

import { ConflictError, getLogger, systemDb } from '../kernel';

const log = getLogger('user-handover');

/** Models with a required `userId` that cascades on delete, all scoped by `tenantId`. */
export const HANDED_OVER_MODELS = [
  'contact',
  'tag',
  'customField',
  'contactNote',
  'messageTemplate',
  'whatsappConfig',
  'pipeline',
  'deal',
  'broadcast',
  'automation',
  'automationLog',
  'automationPendingExecution',
  'flow',
  'portfolioItem',
] as const;

type Reassign = { updateMany: (args: { where: { userId: string }; data: { userId: string } }) => Promise<{ count: number }> };

/** The workspace owner who receives the records; null when there is none to hand over to. */
async function heirOf(userId: string): Promise<string | null> {
  // systemDb justification: User and Tenant are global tables.
  const profile = await systemDb.profile.findUnique({ where: { userId }, select: { tenant: { select: { ownerUserId: true } } } });
  let owner = profile?.tenant?.ownerUserId ?? null;
  if (!owner) {
    // Removed from the team earlier (no workspace on the profile), but the
    // contacts they added still belong to one.
    const contact = await systemDb.contact.findFirst({ where: { userId }, select: { tenant: { select: { ownerUserId: true } } } });
    owner = contact?.tenant.ownerUserId ?? null;
  }
  return owner && owner !== userId ? owner : null;
}

/**
 * Ends the user's sessions, hands their records to the workspace owner and
 * deletes the account. Already-deleted accounts are not an error. Callers
 * have already checked that the caller may delete this user.
 */
export async function deleteMemberAccount(userId: string): Promise<void> {
  const user = await systemDb.user.findUnique({ where: { id: userId }, select: { id: true, _count: { select: { tenantsOwned: true } } } });
  if (!user) return;
  if (user._count.tenantsOwned > 0) throw new ConflictError('This account owns a workspace, so it cannot be removed as a member.');

  await revokeUserSessions(userId).catch((error: unknown) => log.warn('could not end sessions before delete', { userId, err: error }));
  const heir = await heirOf(userId);
  const handed = await systemDb.$transaction(async (tx) => {
    let count = 0;
    if (heir) {
      for (const model of HANDED_OVER_MODELS) {
        const res = await (tx as unknown as Record<string, Reassign>)[model].updateMany({ where: { userId }, data: { userId: heir } });
        count += res.count;
      }
    }
    await tx.user.deleteMany({ where: { id: userId } });
    return count;
  }, { timeout: 30_000 });
  log.info('member account deleted', { userId, handedOver: handed, heir });
}
