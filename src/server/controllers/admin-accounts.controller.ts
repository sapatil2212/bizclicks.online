/**
 * Super admin: create a tenant account by hand.
 *
 *   POST /api/super-admin/accounts   signup details + plan, expiry date and offline payment
 */

import { z } from 'zod';

import { createHandler, requireSuperAdmin } from '../kernel';
import { adminAccountSchema, createAccountByAdmin } from '../services/admin-accounts.service';

export const adminAccountsController = {
  create: createHandler({
    operation: 'admin.accounts.create',
    auth: 'superAdmin',
    body: adminAccountSchema,
    response: z.any(),
    status: 201,
    rateLimit: { limit: 20, windowMs: 60_000 },
    message: 'Account created.',
    async handle({ body }) {
      const admin = await requireSuperAdmin();
      return createAccountByAdmin(body, admin.email);
    },
  }),
};
